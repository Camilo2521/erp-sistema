'use client';

import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import FormField, { inputClass } from '@/components/FormField';

interface User { id: number; email: string; }
interface Employee { id: number; department: string; salary: number; user?: User; }

interface FormState { userId: string; department: string; salary: string; }
const empty: FormState = { userId: '', department: '', salary: '' };

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [emp, usr] = await Promise.all([
        api.get<{ data: Employee[] }>('/employees'),
        api.get<{ data: User[] }>('/users'),
      ]);
      setEmployees(emp.data.data);
      setUsers(usr.data.data);
    } catch { setError('Error al cargar empleados'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  function openCreate() { setEditing(null); setForm(empty); setModalOpen(true); }
  function openEdit(e: Employee) {
    setEditing(e);
    setForm({ userId: String(e.user?.id ?? ''), department: e.department, salary: String(e.salary) });
    setModalOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = { userId: Number(form.userId), department: form.department, salary: Number(form.salary) };
      if (editing) await api.put(`/employees/${editing.id}`, { department: form.department, salary: Number(form.salary) });
      else await api.post('/employees', payload);
      setModalOpen(false);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      alert(msg ?? 'Error al guardar');
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/employees/${deleteTarget.id}`);
      setDeleteTarget(null);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      alert(msg ?? 'Error al eliminar empleado');
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Gestión de Empleados</h1>
        <button onClick={openCreate} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
          + Nuevo Empleado
        </button>
      </div>

      {loading && <p className="text-gray-500">Cargando...</p>}
      {error && <p className="text-red-600 bg-red-50 p-3 rounded">{error}</p>}

      {!loading && !error && (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border border-gray-200 rounded-lg shadow-sm">
            <thead className="bg-gray-50">
              <tr>
                {['ID', 'Usuario', 'Departamento', 'Salario', 'Acciones'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-sm font-semibold text-gray-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {employees.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-500">Sin empleados registrados</td></tr>
              ) : employees.map(emp => (
                <tr key={emp.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-700">{emp.id}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{emp.user?.email ?? '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{emp.department}</td>
                  <td className="px-4 py-3 text-sm text-green-700 font-semibold">${Number(emp.salary).toLocaleString('es-CO')}</td>
                  <td className="px-4 py-3 text-sm flex gap-2">
                    <button onClick={() => openEdit(emp)} className="text-blue-600 hover:underline">Editar</button>
                    <button onClick={() => setDeleteTarget(emp)} className="text-red-600 hover:underline">Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={editing ? 'Editar Empleado' : 'Nuevo Empleado'} onClose={() => setModalOpen(false)}>
        <div className="space-y-4">
          {!editing && (
            <FormField label="Usuario" required>
              <select value={form.userId} onChange={e => setForm(f => ({ ...f, userId: e.target.value }))} className={inputClass}>
                <option value="">Selecciona un usuario</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.email}</option>)}
              </select>
            </FormField>
          )}
          <FormField label="Departamento" required>
            <input type="text" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} className={inputClass} placeholder="Ej: Ventas" />
          </FormField>
          <FormField label="Salario (COP)" required>
            <input type="number" value={form.salary} onChange={e => setForm(f => ({ ...f, salary: e.target.value }))} className={inputClass} min="0" step="1000" />
          </FormField>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">Cancelar</button>
            <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Eliminar Empleado"
        message={`¿Eliminar al empleado de ${deleteTarget?.user?.email}? Esta acción no se puede deshacer.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
