import { DEFAULT_ANIMAL, isAnimalId, spriteUrl } from './animals'
import { AnimationModel, AnimationState, createAnimation, keystroke, tick } from './animation'

export { AnimationState } from './animation'

const FRAMES_PER_SHEET = 4

export const SCALE_WIDTHS: Record<string, number> = {
  large: 300,
  medium: 150,
  small: 100
}

export function scaleWidth(scale: string): number {
  return SCALE_WIDTHS[scale] ?? SCALE_WIDTHS.large
}

export class GameRenderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private animation: AnimationModel = createAnimation(performance.now())

  private animalId: string = DEFAULT_ANIMAL
  private spriteImage: HTMLImageElement | null = null
  private currentFrame: number = 0
  private scale: string = 'large'
  private onDimensionsChange?: (width: number, height: number) => void

  // Where the pet was last drawn, and a copy of the sprite for hit testing
  private drawRect: { x: number; y: number; w: number; h: number } | null = null
  private hitCanvas: HTMLCanvasElement | null = null

  constructor(
    canvas: HTMLCanvasElement,
    onDimensionsChange?: (width: number, height: number) => void
  ) {
    this.canvas = canvas
    this.onDimensionsChange = onDimensionsChange
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Failed to get 2D context')
    this.ctx = ctx

    this.resize()
    window.addEventListener('resize', () => this.resize())

    this.loadSprites(DEFAULT_ANIMAL)
    requestAnimationFrame(() => this.render())
  }

  private loadSprites(requested: string): void {
    const animalId = isAnimalId(requested) ? requested : DEFAULT_ANIMAL
    this.animalId = animalId
    const img = new Image()
    img.src = spriteUrl(animalId)
    img.onload = () => {
      if (this.animalId !== animalId) return // a newer choice won
      this.spriteImage = img
      this.hitCanvas = null
      this.canvas.dataset.animal = animalId
      this.updateDimensions()
    }
  }

  public setAnimal(animalId: string): void {
    this.loadSprites(animalId)
  }

  public setScale(scale: string): void {
    this.scale = scale
    this.updateDimensions()
  }

  private targetSize(): { w: number; h: number } | null {
    if (!this.spriteImage || this.spriteImage.width === 0) return null
    const frameWidth = this.spriteImage.width / FRAMES_PER_SHEET
    const w = scaleWidth(this.scale)
    return { w, h: w / (frameWidth / this.spriteImage.height) }
  }

  private updateDimensions(): void {
    const size = this.targetSize()
    if (size) this.onDimensionsChange?.(size.w, size.h)
  }

  public handleKeystroke(wpm: number): void {
    this.animation = keystroke(this.animation, wpm, performance.now())
  }

  private resize(): void {
    this.canvas.width = window.innerWidth
    this.canvas.height = window.innerHeight
  }

  // True when (x, y) is over a non-transparent pixel of the pet as drawn.
  public checkHit(x: number, y: number): boolean {
    const r = this.drawRect
    if (!this.spriteImage || !r) return false
    if (x < r.x || y < r.y || x >= r.x + r.w || y >= r.y + r.h) return false

    if (!this.hitCanvas) {
      this.hitCanvas = document.createElement('canvas')
      this.hitCanvas.width = this.spriteImage.width
      this.hitCanvas.height = this.spriteImage.height
      this.hitCanvas
        .getContext('2d', { willReadFrequently: true })
        ?.drawImage(this.spriteImage, 0, 0)
    }
    const frameWidth = this.spriteImage.width / FRAMES_PER_SHEET
    const sx = Math.floor(this.currentFrame * frameWidth + ((x - r.x) / r.w) * frameWidth)
    const sy = Math.floor(((y - r.y) / r.h) * this.spriteImage.height)
    const alpha = this.hitCanvas.getContext('2d')?.getImageData(sx, sy, 1, 1).data[3] ?? 0
    return alpha > 32
  }

  private render(): void {
    const { model, frame } = tick(this.animation, performance.now())
    this.animation = model
    this.currentFrame = frame

    // Expose the current pose for automated tests and debugging.
    this.canvas.dataset.frame = String(frame)
    this.canvas.dataset.state = AnimationState[model.state].toLowerCase()

    const { width, height } = this.canvas
    this.ctx.clearRect(0, 0, width, height)

    const size = this.targetSize()
    if (this.spriteImage && size) {
      const frameWidth = this.spriteImage.width / FRAMES_PER_SHEET
      let drawX = (width - size.w) / 2
      let drawY = 0 // the window hugs the sprite, so draw at the top
      this.drawRect = { x: drawX, y: drawY, w: size.w, h: size.h }

      // Shake when typing aggressively
      if (model.state === AnimationState.AGGRESSIVE) {
        drawX += Math.random() * 8 - 4
        drawY += Math.random() * 8 - 4
      }

      this.ctx.drawImage(
        this.spriteImage,
        frame * frameWidth,
        0,
        frameWidth,
        this.spriteImage.height,
        drawX,
        drawY,
        size.w,
        size.h
      )
    }

    requestAnimationFrame(() => this.render())
  }
}
