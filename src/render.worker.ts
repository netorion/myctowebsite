import { createStage, type Request, type Reply } from './stage'
import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url'
import plex from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2?url'
import caveat from '@fontsource/caveat/files/caveat-latin-600-normal.woff2?url'

let renderer: ReturnType<typeof createStage>
const send = (reply: Reply) => self.postMessage(reply)

async function font(name: string, url: string, weight: string) {
  const face = new FontFace(name, 'url(' + new URL(url, self.location.href).href + ')', {
    weight,
    display: 'swap',
  })
  const scope = self as unknown as { fonts: FontFaceSet }
  scope.fonts.add(await face.load())
}

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    switch (data.type) {
      case 'init': {
        // Worker canvases have their own FontFaceSet. Use the same files as the page.
        const loading = Promise.all([
          font('Inter Variable', inter, '100 900'),
          font('IBM Plex Mono', plex, '400'),
          font('Caveat', caveat, '600'),
        ])
        data.canvas.addEventListener('webglcontextlost', () => send({ type: 'lost' }))
        renderer = createStage(data.canvas, data.setup)
        await loading
        send({ type: 'ready' })
        break
      }
      case 'draw':
        send(renderer.draw(data.frame))
        break
      case 'hit':
        send({ type: 'hit', index: renderer.hit(data.x, data.y), id: data.id })
        break
      case 'release':
        renderer.release()
        break
    }
  } catch (error) {
    console.info('Worker renderer unavailable.', error)
    send({ type: 'lost' })
  }
}
