
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function configureSitemap(siteUrl) {
  let sitemapPath
  let robotsPath
  let isBuild = false

  return {
    name: 'configure-sitemap',
    configResolved(config) {
      sitemapPath = resolve(config.root, config.build.outDir, 'sitemap.xml')
      robotsPath = resolve(config.root, config.build.outDir, 'robots.txt')
      isBuild = config.command === 'build'
    },
    closeBundle() {
      if (!isBuild) return

      if (!siteUrl) {
        console.warn('VITE_SITE_URL is unset; configure it to generate absolute sitemap URLs.')
        return
      }

      const parsedUrl = new URL(siteUrl)
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('VITE_SITE_URL must use HTTP or HTTPS.')
      }

      const baseUrl = `${parsedUrl.origin}${parsedUrl.pathname}`.replace(/\/+$/, '')
      const escapedBaseUrl = baseUrl.replaceAll('&', '&amp;')
      const sitemap = readFileSync(sitemapPath, 'utf8')
      const robots = readFileSync(robotsPath, 'utf8')
      writeFileSync(sitemapPath, sitemap.replaceAll('{{SITE_URL}}', escapedBaseUrl))
      writeFileSync(robotsPath, robots.replaceAll('{{SITE_URL}}', baseUrl))
    },
  }
}

export default defineConfig(({ mode }) => {
  const { VITE_SITE_URL = '' } = loadEnv(mode, process.cwd(), 'VITE_')

  return {
    plugins: [react(), tailwindcss(), configureSitemap(VITE_SITE_URL)],
  }
})
