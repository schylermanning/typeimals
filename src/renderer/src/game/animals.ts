// The animals a user can pick. To add one, drop a 4-frame sprite sheet in
// assets/animals/<id>/spritesheet.png and add an entry here.
export const ANIMALS = [
  { id: 'bear', name: 'Bear' },
  { id: 'cat', name: 'Cat' },
  { id: 'dog', name: 'Dog' },
  { id: 'fish', name: 'Fish' },
  { id: 'hedgehog', name: 'Hedgehog' },
  { id: 'raccoon', name: 'Raccoon' }
] as const

export type AnimalId = (typeof ANIMALS)[number]['id']

export const DEFAULT_ANIMAL: AnimalId = 'dog'

const spriteUrls = import.meta.glob<string>('../assets/animals/*/spritesheet.png', {
  eager: true,
  query: '?url',
  import: 'default'
})

export function isAnimalId(value: unknown): value is AnimalId {
  return ANIMALS.some((a) => a.id === value)
}

export function spriteUrl(id: string): string {
  const animal = isAnimalId(id) ? id : DEFAULT_ANIMAL
  return spriteUrls[`../assets/animals/${animal}/spritesheet.png`]
}
