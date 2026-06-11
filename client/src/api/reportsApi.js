import api from './axios.js';

// type in 'applications' | 'interviews' | 'tasks'
// Fetches the CSV as a blob, builds an object URL, and triggers a download
// of `<type>-report.csv`. Returns true on success.
export async function downloadReport(type, params = {}) {
  const res = await api.get(`/reports/${type}.csv`, {
    params,
    responseType: 'blob',
  });

  const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${type}-report.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);

  return true;
}
