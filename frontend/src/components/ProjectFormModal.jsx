/**
 * components/ProjectFormModal.jsx — layihə yarat / redaktə et
 * project ötürülməyibsə → yeni layihə
 */
import { useState } from 'react'
import { useCreateProjectMutation, useUpdateProjectMutation } from '../api/projectsApi'
import { useToast } from '../hooks/useToast'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import { ProjectMark } from './Avatar'
import Icon from './Icon'
import Modal from './Modal'
import { Spinner } from './Spinner'

// ─────────────────────────────────────────────────────────────
// ProjectForm — forma: project verilibsə redaktə, yoxsa yeni layihə.
// onDone(saved) — uğurlu yadda saxlamadan sonra, onCancel — "Ləğv et".
// ─────────────────────────────────────────────────────────────
function ProjectForm({ project, onDone, onCancel }) {
  const isEdit = Boolean(project)
  const [name, setName] = useState(project?.name ?? '')
  const [description, setDescription] = useState(project?.description ?? '')
  const [localError, setLocalError] = useState('')
  // Hər iki mutation hook-u həmişə çağırılır (hook-ları şərtlə çağırmaq olmaz), lazım olan aşağıda seçilir.
  const [createProject, createState] = useCreateProjectMutation()
  const [updateProject, updateState] = useUpdateProjectMutation()
  const toast = useToast()

  // Hansı rejimdəyiksə, həmin mutation-un vəziyyəti götürülür.
  const { isLoading, error } = isEdit ? updateState : createState
  const fieldErrors = getFieldErrors(error)
  // Xəta var, amma heç bir sahəyə aid deyilsə — formanın yuxarısında ümumi mesaj.
  const generalError = error && !Object.keys(fieldErrors).length ? getErrorMessage(error) : ''

  // Əvvəl lokal yoxlama (ad ən azı 2 simvol), sonra serverə göndərmə.
  async function handleSubmit(e) {
    e.preventDefault()
    if (name.trim().length < 2) {
      setLocalError('Ad ən azı 2 simvol olmalıdır')
      return
    }
    setLocalError('')
    const body = { name: name.trim(), description: description.trim() }
    try {
      // Redaktədə id + sahələr, yaratmada yalnız sahələr göndərilir. unwrap() serverin qaytardığı layihəni verir.
      const saved = isEdit
        ? await updateProject({ id: project._id, ...body }).unwrap()
        : await createProject(body).unwrap()
      toast.success(isEdit ? 'Layihə yeniləndi' : 'Layihə yaradıldı')
      onDone(saved)
    } catch {
      // aşağıda göstərilir
    }
  }

  // Lokal xəta üstündür, yoxdursa serverin "name" xətası.
  const nameError = localError || fieldErrors.name

  return (
    // noValidate — brauzerin öz xəta baloncukları söndürülür, xətaları özümüz göstəririk.
    <form className="grid gap-5" onSubmit={handleSubmit} noValidate>
      {generalError && (
        <div className="alert alert-error">
          <Icon name="alert" size={17} className="mt-px" />
          {generalError}
        </div>
      )}

      <div className="flex items-end gap-3">
        {/* Nişan addan yaranır — yazdıqca necə görünəcəyini göstəririk */}
        <ProjectMark name={name.trim() || '?'} size={40} />
        {/* data-autofocus — Modal açılanda fokus bu sahəyə verilir (Modal.jsx) */}
        <label className="field flex-1">
          <span>Layihənin adı</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoFocus
            data-autofocus
            aria-invalid={Boolean(nameError)}
            placeholder="Məs.: Mobil tətbiq v2"
          />
        </label>
      </div>
      {nameError && (
        <small className="field-error -mt-3">
          <Icon name="alert" size={13} /> {nameError}
        </small>
      )}

      <label className="field">
        <span>
          Təsvir <span className="font-normal text-ink-3">— istəyə bağlı</span>
        </span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Layihənin məqsədi, son tarix, vacib linklər…"
        />
        {fieldErrors.description && <small className="field-error">{fieldErrors.description}</small>}
      </label>

      {/* -mx-5 -mb-5 — Modal gövdəsinin daxili boşluğunu (p-5) "yeyir": düymə paneli kənarlara qədər uzanır */}
      <div className="-mx-5 -mb-5 flex justify-end gap-2 border-t border-line bg-surface-2 px-5 py-3">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={isLoading}>
          Ləğv et
        </button>
        <button type="submit" className="btn btn-primary" disabled={isLoading}>
          {isLoading && <Spinner size={14} />}
          {isEdit ? 'Yadda saxla' : 'Layihəni yarat'}
        </button>
      </div>
    </form>
  )
}

// ─────────────────────────────────────────────────────────────
// ProjectFormModal — props: open, project (redaktə üçün), onClose, onSaved (istəyə bağlı).
// ─────────────────────────────────────────────────────────────
export default function ProjectFormModal({ open, project, onClose, onSaved }) {
  return (
    <Modal open={open} onClose={onClose} title={project ? 'Layihəni redaktə et' : 'Yeni layihə'}>
      {/* open && — forma yalnız pəncərə açıq olanda yaradılır: hər açılışda state sıfırdan başlayır */}
      {/* (əvvəlki yazılar və xətalar qalmır). */}
      {open && (
        <ProjectForm
          project={project}
          onCancel={onClose}
          onDone={(saved) => {
            // "?.()" — onSaved verilməyibsə çağırılmır.
            onSaved?.(saved)
            onClose()
          }}
        />
      )}
    </Modal>
  )
}