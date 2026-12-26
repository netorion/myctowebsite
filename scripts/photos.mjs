import sharp from 'sharp'
import { readdirSync, mkdirSync } from 'node:fs'
mkdirSync('public/img', { recursive: true })
for (const [name, key] of Object.entries({
  studio: 'black suit',
  casual: 'Stool',
  hall: 'hallway',
  lead: 'Armchair',
  bio: 'Thoughtful',
  blue: 'in Blue',
  gray: 'Light Gray',
})) {
  const file = readdirSync('../photos').find((s) => s.includes(key))
  for (const width of [480, name === 'gray' ? 1200 : 941]) {
    await sharp('../photos/' + file)
      .resize({ width })
      .webp({ quality: name === 'studio' ? 91 : 85 })
      .toFile('public/img/' + name + width + '.webp')
  }
}
