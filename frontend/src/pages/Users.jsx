/**
 * pages/Users.jsx — [Admin] istifadəçilərin idarəsi
 */
import { useState } from 'react'
import { useGetUsersQuery, useUpdateUserMutation } from '../api/usersApi'
import Avatar from '../components/Avatar'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import { Page, PageHeader, Toolbar } from '../components/Page'
import Pagination from '../components/Pagination'
import SearchInput from '../components/SearchInput'
import Segmented from '../components/Segmented'
import { SkeletonRows } from '../components/Spinner'
import { useAuth } from '../hooks/useAuth'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../hooks/useToast'
import { getErrorMessage } from '../utils/errors'
import { formatDate, formatDateTime } from '../utils/format'

// Rol filtri. value: "" — hamısı (parametr göndərilmir).
const ROLE_FILTERS = [
  { value: '', label: 'Hamısı' },
  { value: 'user', label: 'İstifadəçilər' },
  { value: 'admin', label: 'Adminlər' },
]

// Cədvəl klassları — 720px-dən dar ekranda sətirlər kart kimi düzülür
const TH = 'border-b border-line bg-surface-2 px-4 py-2.5 text-left text-[12.5px] font-medium whitespace-nowrap text-ink-3'
const TD = 'border-b border-line px-4 py-3 align-middle max-[720px]:border-0 max-[720px]:p-0'
const TR =
  '[&:last-child>td]:border-b-0 max-[720px]:grid max-[720px]:grid-cols-2 max-[720px]:items-center max-[720px]:gap-x-3 max-[720px]:gap-y-2.5 max-[720px]:border-b max-[720px]:border-line max-[720px]:px-4 max-[720px]:py-3.5 max-[720px]:last:border-b-0'

/** Aktiv / deaktiv açarı */
function Switch({ checked, disabled, onChange, label }) {
  return (
    // role="switch" + aria-checked — ekran oxuyucu bunu açar (on/off) kimi oxuyur.
    // İçəridəki dairə checked olanda translate-x-4 ilə sağa sürüşür.
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className="group inline-flex items-center gap-2.5 text-[13.5px] disabled:cursor-not-allowed disabled:opacity-55"
    >
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? 'bg-success' : 'bg-line-strong'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-card transition-transform ${checked ? 'translate-x-4' : ''
            }`}
        />
      </span>
      <span className={checked ? 'text-ink' : 'text-ink-3'}>{checked ? 'Aktiv' : 'Deaktiv'}</span>
    </button>
  )
}

// ─────────────────────────────────────────────────────────────
// Users — [Admin] istifadəçilər. Bu səhifəyə yalnız admin girə bilir (RouteGuards → AdminRoute).
// ─────────────────────────────────────────────────────────────
export default function Users() {
  useDocumentTitle('İstifadəçilər')
  const { user: me } = useAuth()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  // pendingId — hazırda dəyişdirilən istifadəçi (onun sətrindəki idarəetmələr bloklanır).
  const [pendingId, setPendingId] = useState(null)
  const debouncedSearch = useDebounce(search.trim())

  // Burada filtrlər URL-də yox, state-də saxlanılır (səhifə yenilənəndə sıfırlanır).
  const { data, isLoading, isFetching, isError, error } = useGetUsersQuery({
    page,
    limit: 20,
    sort: '-createdAt',
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(role && { role }),
  })
  const [updateUser] = useUpdateUserMutation()

  // Rol və aktivlik dəyişməsi üçün ortaq funksiya. finally — nəticədən asılı olmayaraq kilidi açır.
  async function change(id, body, message) {
    setPendingId(id)
    try {
      await updateUser({ id, ...body }).unwrap()
      toast.success(message)
    } catch (err) {
      toast.error(err)
    } finally {
      setPendingId(null)
    }
  }

  const users = data?.users ?? []

  return (
    <Page>
      <PageHeader
        title="İstifadəçilər"
        subtitle="Rolları dəyişin və hesabları aktivləşdirin. Deaktiv hesab sistemə daxil ola bilmir."
      />

      <Toolbar>
        <SearchInput
          value={search}
          onChange={(value) => {
            // Axtarış dəyişəndə 1-ci səhifəyə qayıdılır.
            setSearch(value)
            setPage(1)
          }}
          placeholder="Ad və ya e-poçt"
          label="İstifadəçi axtar"
        />
        <span className="flex-1 max-sm:hidden" />
        <Segmented
          label="Rol"
          options={ROLE_FILTERS}
          value={role}
          onChange={(value) => {
            setRole(value)
            setPage(1)
          }}
        />
      </Toolbar>

      {isError && (
        <div className="alert alert-error">
          <Icon name="alert" size={17} className="mt-px" />
          {getErrorMessage(error)}
        </div>
      )}

      {isLoading && (
        <div className="overflow-hidden rounded-panel border border-line">
          <SkeletonRows rows={8} />
        </div>
      )}

      {/* data && — "heç kim tapılmadı" yalnız cavab gələndən sonra (yüklənərkən yox) */}
      {data && users.length === 0 && (
        <div className="rounded-panel border border-dashed border-line-strong">
          <EmptyState icon="search" title="Heç kim tapılmadı" text="Axtarışı dəyişin və ya rol filtrini söndürün." />
        </div>
      )}

      {users.length > 0 && (
        <div
          className={`overflow-x-auto rounded-panel border border-line transition-opacity ${isFetching ? 'opacity-60' : ''}`}
        >
          <table className="w-full border-collapse text-[14px]">
            <thead className="max-[720px]:hidden">
              <tr>
                <th className={TH}>İstifadəçi</th>
                <th className={TH}>Rol</th>
                <th className={TH}>Hesab</th>
                <th className={TH}>Son giriş</th>
                <th className={TH}>Qeydiyyat</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                // isMe — admin öz rolunu və hesabını dəyişə bilməz (özünü təsadüfən bloklamasın). busy — sorğu gedir.
                const isMe = u._id === me?._id
                const busy = pendingId === u._id
                return (
                  <tr key={u._id} className={TR}>
                    <td className={`${TD} max-[720px]:col-span-2`}>
                      <span className={`inline-flex min-w-0 items-center gap-3 ${u.isActive ? '' : 'opacity-60'}`}>
                        <Avatar name={u.name} size={34} />
                        <span className="grid min-w-0 leading-snug">
                          <strong className="truncate font-semibold">
                            {u.name} {isMe && <span className="font-normal text-ink-3">(siz)</span>}
                          </strong>
                          <span className="truncate text-[13px] text-ink-2">{u.email}</span>
                        </span>
                      </span>
                    </td>
                    <td className={TD}>
                      <select
                        className="select-inline"
                        value={u.role}
                        disabled={isMe || busy}
                        onChange={(e) => change(u._id, { role: e.target.value }, 'Rol dəyişdirildi')}
                        aria-label={`${u.name} — rol`}
                        title={isMe ? 'Öz rolunuzu dəyişə bilməzsiniz' : undefined}
                      >
                        <option value="user">İstifadəçi</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className={`${TD} max-[720px]:justify-self-end`}>
                      <Switch
                        checked={u.isActive}
                        disabled={isMe || busy}
                        label={`${u.name} — hesab ${u.isActive ? 'aktivdir' : 'deaktivdir'}`}
                        onChange={() =>
                          change(
                            u._id,
                            { isActive: !u.isActive },
                            u.isActive ? 'Hesab deaktiv edildi' : 'Hesab aktivləşdirildi',
                          )
                        }
                      />
                    </td>
                    <td className={`${TD} text-[13.5px] text-ink-2 max-[720px]:text-[12.5px]`}>
                      {/* Dar ekranda cədvəl başlığı yoxdur, ona görə etiket xananın içində yazılır */}
                      <span className="text-ink-3 min-[721px]:hidden">Son giriş: </span>
                      {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Heç vaxt'}
                    </td>
                    <td
                      className={`${TD} text-[13.5px] text-ink-2 max-[720px]:justify-self-end max-[720px]:text-[12.5px]`}
                    >
                      <span className="text-ink-3 min-[721px]:hidden">Qeydiyyat: </span>
                      {formatDate(u.createdAt)}
                    </td>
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