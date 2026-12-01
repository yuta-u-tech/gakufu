import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 独自ドメイン運用時は base を '/' にする
export default defineConfig({ plugins: [react()], base: process.env.VITE_BASE ?? '/' })
