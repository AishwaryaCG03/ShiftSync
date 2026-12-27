import { useEffect, useState } from 'react'
import Button from '../ui/Button'
import TextField from '../ui/TextField'

const blankEmployee = {
  department: '',
  designation: '',
  email: '',
  employeeId: '',
  fullName: '',
  maxWeeklyHours: '40',
  password: '',
  skills: '',
}

function employeeToForm(employee) {
  if (!employee) {
    return blankEmployee
  }

  return {
    department: employee.department || '',
    designation: employee.designation || '',
    email: employee.email || '',
    employeeId: employee.employeeId || '',
    fullName: employee.fullName || '',
    maxWeeklyHours: String(employee.maxWeeklyHours ?? 40),
    password: '',
    skills: (employee.skills || []).join(', '),
  }
}

function EmployeeForm({ employee, isSaving, onCancel, onSubmit }) {
  const isEditing = Boolean(employee)
  const [form, setForm] = useState(() => employeeToForm(employee))
  const [errors, setErrors] = useState({})

  useEffect(() => {
    setForm(employeeToForm(employee))
    setErrors({})
  }, [employee])

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = {}

    for (const field of ['fullName', 'department', 'designation']) {
      if (!form[field].trim()) {
        nextErrors[field] = 'This field is required.'
      }
    }

    if (!isEditing) {
      if (!form.email.trim()) {
        nextErrors.email = 'Email is required.'
      }

      if (!form.employeeId.trim()) {
        nextErrors.employeeId = 'Employee ID is required.'
      }

      if (form.password.length < 12) {
        nextErrors.password = 'Use at least 12 characters for the temporary password.'
      }
    }

    const hours = Number(form.maxWeeklyHours)

    if (!Number.isInteger(hours) || hours < 1 || hours > 168) {
      nextErrors.maxWeeklyHours = 'Enter a whole number from 1 to 168.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    const payload = {
      department: form.department.trim(),
      designation: form.designation.trim(),
      fullName: form.fullName.trim(),
      maxWeeklyHours: hours,
      skills: form.skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean),
    }

    if (!isEditing) {
      payload.email = form.email.trim()
      payload.employeeId = form.employeeId.trim()
      payload.password = form.password
    }

    onSubmit(payload)
  }

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          error={errors.fullName}
          id="employee-full-name"
          label="Full name"
          onChange={updateField('fullName')}
          value={form.fullName}
        />
        {!isEditing && (
          <TextField
            error={errors.employeeId}
            id="employee-id"
            label="Employee ID"
            onChange={updateField('employeeId')}
            value={form.employeeId}
          />
        )}
        {!isEditing && (
          <TextField
            error={errors.email}
            id="employee-email"
            label="Email address"
            onChange={updateField('email')}
            type="email"
            value={form.email}
          />
        )}
        <TextField
          error={errors.department}
          id="employee-department"
          label="Department"
          onChange={updateField('department')}
          value={form.department}
        />
        <TextField
          error={errors.designation}
          id="employee-designation"
          label="Designation"
          onChange={updateField('designation')}
          value={form.designation}
        />
        <TextField
          error={errors.maxWeeklyHours}
          id="employee-max-hours"
          label="Maximum weekly hours"
          min="1"
          onChange={updateField('maxWeeklyHours')}
          type="number"
          value={form.maxWeeklyHours}
        />
      </div>
      <TextField
        hint="Separate skills with commas."
        id="employee-skills"
        label="Skills"
        onChange={updateField('skills')}
        placeholder="Scheduling, customer support"
        value={form.skills}
      />
      {!isEditing && (
        <TextField
          error={errors.password}
          hint="The Employee will be required to change this initial password on first sign in."
          id="employee-password"
          label="Temporary password"
          onChange={updateField('password')}
          type="password"
          value={form.password}
        />
      )}
      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
        <Button disabled={isSaving} onClick={onCancel} variant="secondary">
          Cancel
        </Button>
        <Button isLoading={isSaving} type="submit">
          {isEditing ? 'Save changes' : 'Create employee'}
        </Button>
      </div>
    </form>
  )
}

export default EmployeeForm
