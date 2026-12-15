/**
 * pages/Users.jsx — [Admin] istifadəçilərin idarəsi
 */
import { useState } from 'react'
import { useGetUsersQuery, useUpdateUserMutation } from '../api/usersApi'
import Avatar from '../components/Avatar'
import { Page, PageHeader, Toolbar } from '../components/Page'
import Pagination from '../components/Pagination'
import SearchInput from '../components/SearchInput'
import { PageLoader } from '../components/Spinner'
import { useAuth } from '../hooks/useAuth'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../hooks/useToast'
import { getErrorMessage } from '../utils/errors'
import { formatDate, formatDateTime } from '../utils/format'

// Cədvəl klassları — 700px-dən dar ekranda sətirlər kart kimi düzülür
const TH =
  'border-b border-line bg-surface-2 px-3.5 py-[11px] text-left text-[12.5px] font-semibold whitespace-nowrap text-ink-2'
const TD = 'border-b border-line px-3.5 py-[11px] align-middle max-[700px]:border-0 max-[700px]:p-0'
const TR =
  '[&:last-child>td]:border-b-0 max-[700px]:grid max-[700px]:grid-cols-2 max-[700px]:gap-2 max-[700px]:border-b max-[700px]:border-line max-[700px]:px-3.5 max-[700px]:py-3'

export default function Users() {
  useDocumentTitle('İstifadəçilər')
  const { user: me } = useAuth()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebounce(search.trim())

  const { data, isLoading, isFetching, isError, error } = useGetUsersQuery({
    page,
    limit: 20,
    sort: '-createdAt',
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(role && { role }),
  })
  const [updateUser, { isLoading: saving }] = useUpdateUserMutation()

  async function change(id, body, message) {
    try {
      await updateUser({ id, ...body }).unwrap()
      toast.success(message)
    } catch (err) {
      toast.error(err)
    }
  }

  return (
    <Page>
      <PageHeader title="İstifadəçilər" subtitle="Rolları və hesabların aktivliyini idarə edin." />

      <Toolbar>
        <SearchInput
          value={search}
          onChange={(value) => {
            setSearch(value)
            setPage(1)
          }}
          placeholder="Ad və ya e-poçt…"
          label="İstifadəçi axtar"
        />
        <select
          className="w-auto min-w-[150px]"
          value={role}
          onChange={(e) => {
            setRole(e.target.value)
            setPage(1)
          }}
          aria-label="Rol"
        >
          <option value="">Bütün rollar</option>
          <option value="user">İstifadəçi</option>
          <option value="admin">Admin</option>
        </select>
      </Toolbar>

      {isLoading && <PageLoader />}
      {isError && <div className="alert alert-error">{getErrorMessage(error)}</div>}

      {data && (
        <div
          className={`overflow-x-auto rounded-[10px] border border-line bg-surface shadow-card transition-opacity ${
            isFetching ? 'opacity-60' : ''
          }`}
        >
          <table className="w-full border-collapse text-sm">
            <thead className="max-[700px]:hidden">
              <tr>
                <th className={TH}>İstifadəçi</th>
                <th className={TH}>Rol</th>
                <th className={TH}>Status</th>
                <th className={TH}>Son giriş</th>
                <th className={TH}>Qeydiyyat</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => {
                const isMe = u._id === me?._id
                return (
                  <tr key={u._id} className={TR}>
                    <td className={`${TD} max-[700px]:col-span-2`}>
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <Avatar name={u.name} size={30} />
                        <span className="grid min-w-0">
                          <strong className="truncate">
                            {u.name} {isMe && <span className="font-normal text-ink-2">(siz)</span>}
                          </strong>
                          <span className="truncate text-[13px] text-ink-2">{u.email}</span>
                        </span>
                      </span>
                    </td>
                    <td className={TD}>
                      <select
                        className="select-inline"
                        value={u.role}
                        disabled={isMe || saving}
                        onChange={(e) => change(u._id, { role: e.target.value }, 'Rol dəyişdirildi')}
                        aria-label={`${u.name} rolu`}
                      >
                        <option value="user">İstifadəçi</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className={TD}>
                      <button
                        type="button"
                        className={`h-[26px] rounded-full px-[11px] text-[12.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${
                          u.isActive ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
                        }`}
                        disabled={isMe || saving}
                        onClick={() =>
                          change(
                            u._id,
                            { isActive: !u.isActive },
                            u.isActive ? 'Hesab deaktiv edildi' : 'Hesab aktivləşdirildi',
                          )
                        }
                        title={u.isActive ? 'Deaktiv et' : 'Aktivləşdir'}
                      >
                        {u.isActive ? 'Aktiv' : 'Deaktiv'}
                      </button>
                    </td>
                    <td className={`${TD} text-ink-2`}>{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—'}</td>
                    <td className={`${TD} text-ink-2`}>{formatDate(u.createdAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination meta={data?.meta} onChange={setPage} disabled={isFetching} />
    </Page>
  )
}