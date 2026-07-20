import { defineConfig } from 'vitepress'

export default defineConfig({
  title: "KCA-API",
  description: "Documentación oficial del backend",

  // Este tema es puro diseño limpio y minimalista
  themeConfig: {
    nav: [
      { text: 'Inicio', link: '/' },
      { text: 'Documentación', link: '/arquitectura/' }
    ],

    sidebar: [
      {
        text: 'Arquitectura Core',
        items: [
          { text: 'Estructura del Proyecto', link: '/arquitectura/estructura' },
          { text: 'Motor de Permisos (ABAC)', link: '/arquitectura/permisos' },
          { text: 'Manejador de Errores DB', link: '/arquitectura/errores' }
        ]
      },
      {
        text: 'Base de Datos',
        items: [
          { text: 'El Orquestador (Payload Splitter)', link: '/db/orquestador' },
          { text: 'Query Builder Dinámico', link: '/db/query-builder' }
        ]
      },
      {
        text: 'Infraestructura',
        items: [
          { text: 'Despliegue con PM2', link: '/infra/pm2' }
        ]
      }
    ]
  }
})