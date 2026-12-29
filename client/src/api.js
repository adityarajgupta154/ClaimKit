const defaultBase = import.meta.env.PROD ? 'http://localhost:5000' : ''
export const apiBase = (import.meta.env.VITE_API_BASE_URL || defaultBase).replace(/\/+$/, '')
