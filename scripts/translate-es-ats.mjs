/**
 * Comprehensive Spanish (es) translation script for ATS.
 * Translates all English values in the es locale block.
 * 
 * Usage: node scripts/translate-es-ats.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fp = path.resolve(__dirname, '../ats/src/lib/translations.ts');
let content = fs.readFileSync(fp, 'utf-8');

// ── Spanish Translation Dictionary ──
// Brand names, tech terms (API, SSO, Kanban, PDF, etc.) stay as-is
const ES = {
  // Navigation
  'nav.home': 'Inicio',
  'nav.features': 'Características',
  'nav.pricing': 'Precios',
  'nav.about': 'Acerca de',
  'nav.contact': 'Contacto',
  'nav.faq': 'Preguntas Frecuentes',
  'nav.login': 'Iniciar sesión',
  'nav.getStarted': 'Comenzar',
  'nav.terms': 'Términos',
  'nav.privacy': 'Privacidad',
  'footer.product': 'Producto',
  'footer.company': 'Empresa',
  'footer.legal': 'Legal',
  'footer.tagline': 'El ATS integral para equipos de RRHH modernos. Evaluación automática, pipeline Kanban, análisis y más.',
  'nav.enterprise': 'Empresas',
  'nav.badge.new': 'Nuevo',
  'nav.solutions': 'Soluciones',
  'nav.resources': 'Recursos',
  'nav.mega.tagline': 'Plataforma integral ATS + HRMS',
  'nav.mega.product': 'Producto',
  'nav.mega.solutions': 'Soluciones',
  'nav.mega.resources': 'Recursos',
  'nav.m.ai.label': 'Automatización',
  'nav.m.ai.desc': 'Contratación inteligente con automatización',
  'nav.m.integrations.label': 'Integraciones',
  'nav.m.integrations.desc': 'Más de 50 conexiones nativas',
  'nav.m.features.label': 'Todas las funciones',
  'nav.m.features.desc': 'Lista completa de funciones',
  'nav.m.enterprise.label': 'Empresas',
  'nav.m.enterprise.desc': 'Para grandes organizaciones',
  'nav.m.customers.label': 'Casos de éxito',
  'nav.m.customers.desc': 'Historias de éxito de clientes',
  'nav.m.security.label': 'Seguridad',
  'nav.m.security.desc': 'Seguridad de nivel empresarial',
  'nav.m.blog.label': 'Blog y guías',
  'nav.m.blog.desc': 'Consejos y perspectivas de contratación',
  'nav.m.help.label': 'Centro de ayuda',
  'nav.m.help.desc': 'Preguntas frecuentes y documentación',
  'nav.m.contact.label': 'Contáctenos',
  'nav.m.contact.desc': 'Póngase en contacto',
  'nav.m.demo.title': 'Agende una demo en vivo',
  'nav.m.demo.desc': 'Vea la plataforma completa en 20 minutos',
  'nav.m.demo.btn': 'Solicitar demo',
  'nav.mobile.nav': 'Navegación',
  'nav.mobile.demo.title': 'Agendar demo',
  'nav.mobile.demo.desc': 'Recorrido del producto de 20 min',
  'nav.mobile.demo.btn': 'Reservar ahora',
  'nav.loginBtn': 'Iniciar sesión',
  'nav.startFree': 'Comenzar gratis',
  'nav.freeTrial': 'Prueba gratuita',
  'nav.noCredit': 'Autogestionado · Código fuente completo · Personalizable',

  // Footer
  'footer.resources': 'Recursos',
  'footer.badge': 'Plataforma de contratación inteligente',
  'footer.headline': 'Construye el equipo de tus sueños',
  'footer.headlineAccent': 'De forma simple.',
  'footer.heroDesc': 'ATS integral creado para equipos modernos — evaluación inteligente, pipeline Kanban, flujos automatizados, análisis avanzados.',
  'footer.startFree': 'Comenzar gratis',
