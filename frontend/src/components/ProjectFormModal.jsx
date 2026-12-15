/**
 * components/ProjectFormModal.jsx — layihə yarat / redaktə et
 * project ötürülməyibsə → yeni layihə
 */
import { useState } from 'react'
import { useCreateProjectMutation, useUpdateProjectMutation } from '../api/projectsApi'
import { useToast } from '../hooks/useToast'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import Modal from './Modal'
import { Spinner } from './Spinner'

function ProjectForm({ project, onDone, onCancel }) {
  const isEdit = Boolean(project)
  const [name, setName] = useState(project?.name ?? '')
  const [description, setDescription] = useState(project?.description ?? '')
  const [localError, setLocalError] = useState('')
  const [createProject, createState] = useCreateProjectMutation()
  const [updateProject, updateState] = useUpdateProjectMutation()
  const toast = useToast()

  const { isLoading, error } = isEdit ? updateState : createState
  const fieldErrors = getFieldErrors(error)
  const generalError = error && !Object.keys(fieldErrors).length ? getErrorMessage(error) : ''

  async function handleSubmit(e) {
    e.preventDefault()
    if (name.trim().length < 2) {
      setLocalError('Ad ən azı 2 simvol olmalıdır')
      return
    }
    setLocalError('')
    const body = { name: name.trim(), description: description.trim() }
    try {
      const saved = isEdit
        ? await updateProject({ id: project._id, ...body }).unwrap()
        : await createProject(body).unwrap()
      toast.success(isEdit ? 'Layihə yeniləndi' : 'Layihə yaradıldı')
      onDone(saved)
    } catch {
      // aşağıda göstərilir
    }
  }

  const nameError = localError || fieldErrors.name

  return (
    <form className="grid gap-4" onSubmit={handleSubmit} noValidate>
      {generalError && <div className="alert alert-error">{generalError}</div>}
      <label className="field">
        <span>Layihənin adı *</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          autoFocus
          aria-invalid={Boolean(nameError)}
          placeholder="Məs.: Mobil tətbiq v2"
        />
        {nameError && <small className="field-error">{nameError}</small>}
      </label>
      <label className="field">
        <span>Təsvir</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Layihənin məqsədi, əsas qeydlər…"
        />
        {fieldErrors.description && <small className="field-error">{fieldErrors.description}</small>}
      </label>
      <div className="mt-1 flex justify-end gap-2.5">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={isLoading}>
          Ləğv et
        </button>
        <button type="submit" className="btn btn-primary" disabled={isLoading}>
          {isLoading && <Spinner size={14} />}
          {isEdit ? 'Yadda saxla' : 'Yarat'}
        </button>
      </div>
    </form>
  )
}

export default function ProjectFormModal({ open, project, onClose, onSaved }) {
  return (
    <Modal open={open} onClose={onClose} title={project ? 'Layihəni redaktə et' : 'Yeni layihə'}>
      {open && (
        <ProjectForm
          project={project}
          onCancel={onClose}
          onDone={(saved) => {
            onSaved?.(saved)
            onClose()
          }}
        />
      )}
    </Modal>
  )
}