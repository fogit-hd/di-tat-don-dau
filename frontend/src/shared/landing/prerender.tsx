import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { GameHub } from '../GameHub.tsx'

/** Build-time only (scripts/prerender-landing.mjs): the landing's HTML for crawlers and first paint. */
export function renderLanding() {
  return renderToStaticMarkup(<StaticRouter location="/"><GameHub /></StaticRouter>)
}
