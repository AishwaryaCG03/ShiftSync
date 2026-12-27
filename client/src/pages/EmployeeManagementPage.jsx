import { Search, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getApiError } from '../api/httpClient'
import {
  createEmployee,
  getEmployees,
  updateEmployee,
  updateEmployeeStatus,
} from '../api/usersApi'
import { useAuth } from '../auth/AuthContext'
import AppShell from '../components/layout/AppShell'
import EmployeeForm from '../components/employees/EmployeeForm'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import PageLoader from '../components/ui/PageLoader'
import TextField from '../components/ui/TextField'
import { useNotifications } from '../feedback/NotificationContext'
import { managerNavigation } from '../navigation'

function StatusBadge({ status }) {
  const isActive = status === 'Active'

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
      {status}
    </span>
  )
}

function EmployeeManagementPage() {
  const { refreshSecurityToken } = useAuth()
  const { notify } = useNotifications()
  const [draftFilters, setDraftFilters] = useState({ department: '', q: '', skill: '', status: '' })
  const [filters, setFilters] = useState(draftFilters)
  const [page, setPage] = useState(1)
  const [employees, setEmployees] = useState([])
  const [pagination, setPagination] = useState({ limit: 20, page: 1, total: 0, totalPages: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [editingEmployee, setEditingEmployee] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [deactivationTarget, setDeactivationTarget] = useState(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  const requestParameters = useMemo(
    () => {
      const parameters = { limit: 20, page }

      for (const [key, value] of Object.entries(filters)) {
        if (value.trim()) {
          parameters[key] = value.trim()
        }
      }

      return parameters
    },
    [filters, page],
  )

  const loadEmployees = useCallback(async () => {
    setIsLoading(true)
    setLoadError('')

    try {
      const response = await getEmployees(requestParameters)
      setEmployees(response.users)
      setPagination(response.pagination)
    } catch (error) {
      setLoadError(getApiError(error, 'Unable to load employees.').message)
    } finally {
      setIsLoading(false)
    }
  }, [requestParameters])

  useEffect(() => {
    loadEmployees()
  }, [loadEmployees])

  const handleFiltersSubmit = (event) => {
    event.preventDefault()
    setPage(1)
    setFilters(draftFilters)
  }

  const handleSecureError = async (error, fallback) => {
    const details = getApiError(error, fallback)

    if (details.code === 'CSRF_INVALID') {
      try {
        await refreshSecurityToken()
        notify('Your security token was renewed. Please retry the action.', 'info')
      } catch (_refreshError) {
        notify('Unable to renew your security token. Refresh the page and try again.', 'error')
      }
      return
    }

    notify(details.message, 'error')
  }

  const handleSave = async (payload) => {
    setIsSaving(true)

    try {
      if (editingEmployee) {
        await updateEmployee(editingEmployee._id, payload)
        notify('Employee details updated.', 'success')
      } else {
        await createEmployee(payload)
        notify('Employee account created. They must change the temporary password on first sign in.', 'success')
      }

      setIsFormOpen(false)
      setEditingEmployee(null)
      await loadEmployees()
    } catch (error) {
      await handleSecureError(error, 'Unable to save the employee.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleStatusUpdate = async (employee, status) => {
    setIsUpdatingStatus(true)

    try {
      await updateEmployeeStatus(employee._id, status)
      notify(status === 'Inactive' ? 'Employee account deactivated and active sessions revoked.' : 'Employee account activated.', 'success')
      setDeactivationTarget(null)
      await loadEmployees()
    } catch (error) {
      await handleSecureError(error, 'Unable to update the account status.')
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  return (
    <AppShell navigation={managerNavigation} title="Employees">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-blue-700">Employee directory</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">Employee access</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Create and maintain employee accounts. New employees must set their own password before accessing ShiftSync.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingEmployee(null)
            setIsFormOpen(true)
          }}
        >
          <UserPlus aria-hidden="true" className="h-4 w-4" />
          Add employee
        </Button>
      </div>

      {isFormOpen && (
        <section className="mt-7 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="text-lg font-semibold text-slate-900">
            {editingEmployee ? `Edit ${editingEmployee.fullName}` : 'Create employee'}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {editingEmployee
              ? 'Update the permitted employment details for this account.'
              : 'The new employee receives a temporary password and must replace it at first sign in.'}
          </p>
          <div className="mt-6">
            <EmployeeForm
              employee={editingEmployee}
              isSaving={isSaving}
              onCancel={() => {
                setEditingEmployee(null)
                setIsFormOpen(false)
              }}
              onSubmit={handleSave}
            />
          </div>
        </section>
      )}

      <form className="mt-7 rounded-xl border border-slate-200 bg-white p-5" onSubmit={handleFiltersSubmit}>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_repeat(3,minmax(0,1fr))_auto] lg:items-end">
          <TextField
            id="employee-search"
            label="Search"
            onChange={(event) => setDraftFilters((current) => ({ ...current, q: event.target.value }))}
            placeholder="Name or employee ID"
            value={draftFilters.q}
          />
          <TextField
            id="department-filter"
            label="Department"
            onChange={(event) => setDraftFilters((current) => ({ ...current, department: event.target.value }))}
            placeholder="Any department"
            value={draftFilters.department}
          />
          <TextField
            id="skill-filter"
            label="Skill"
            onChange={(event) => setDraftFilters((current) => ({ ...current, skill: event.target.value }))}
            placeholder="Any skill"
            value={draftFilters.skill}
          />
          <label className="block text-sm font-medium text-slate-700" htmlFor="status-filter">
            Account status
            <select
              className="mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              id="status-filter"
              onChange={(event) => setDraftFilters((current) => ({ ...current, status: event.target.value }))}
              value={draftFilters.status}
            >
              <option value="">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>
          <Button type="submit">
            <Search aria-hidden="true" className="h-4 w-4" />
            Apply
          </Button>
        </div>
      </form>

      <section className="mt-7">
        {isLoading ? (
          <PageLoader label="Loading employee accounts..." />
        ) : loadError ? (
          <EmptyState
            action={<Button onClick={loadEmployees}>Try again</Button>}
            description={loadError}
            icon={UsersRound}
            title="Employees could not be loaded"
          />
        ) : employees.length === 0 ? (
          <EmptyState
            action={
              <Button
                onClick={() => {
                  setEditingEmployee(null)
                  setIsFormOpen(true)
                }}
              >
                Add employee
              </Button>
            }
            description="No employee accounts match the current search and filters."
            icon={UsersRound}
            title="No employees found"
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3" scope="col">Employee</th>
                    <th className="px-5 py-3" scope="col">Department</th>
                    <th className="px-5 py-3" scope="col">Skills</th>
                    <th className="px-5 py-3" scope="col">Status</th>
                    <th className="px-5 py-3" scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {employees.map((employee) => (
                    <tr key={employee._id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{employee.fullName}</p>
                        <p className="mt-1 text-xs text-slate-500">{employee.employeeId} - {employee.email}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        <p>{employee.department}</p>
                        <p className="mt-1 text-xs text-slate-500">{employee.designation}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {employee.skills?.length ? employee.skills.join(', ') : <span className="text-slate-400">No skills listed</span>}
                      </td>
                      <td className="px-5 py-4"><StatusBadge status={employee.status} /></td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            className="text-sm font-semibold text-blue-700 hover:text-blue-800"
                            onClick={() => {
                              setEditingEmployee(employee)
                              setIsFormOpen(true)
                            }}
                            type="button"
                          >
                            Edit
                          </button>
                          {employee.status === 'Active' ? (
                            <button
                              className="text-sm font-semibold text-rose-700 hover:text-rose-800"
                              onClick={() => setDeactivationTarget(employee)}
                              type="button"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                              onClick={() => handleStatusUpdate(employee, 'Active')}
                              type="button"
                            >
                              Activate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
              <p>{pagination.total} employee{pagination.total === 1 ? '' : 's'} found</p>
              <div className="flex items-center gap-3">
                <Button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} variant="secondary">
                  Previous
                </Button>
                <span>Page {pagination.page} of {Math.max(1, pagination.totalPages)}</span>
                <Button
                  disabled={pagination.totalPages === 0 || page >= pagination.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  variant="secondary"
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        confirmLabel="Deactivate employee"
        description={`Deactivate ${deactivationTarget?.fullName || 'this employee'}? Their active ShiftSync sessions will be revoked immediately.`}
        isLoading={isUpdatingStatus}
        onCancel={() => setDeactivationTarget(null)}
        onConfirm={() => handleStatusUpdate(deactivationTarget, 'Inactive')}
        open={Boolean(deactivationTarget)}
        title="Deactivate employee account"
      />
    </AppShell>
  )
}

export default EmployeeManagementPage
