// Types of states the animal can be in based on typing speed/activity
export enum AnimationState {
  IDLE = 0,
  STARTING = 1,
  TYPING = 2,
  AGGRESSIVE = 3
}

export class GameRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private state: AnimationState = AnimationState.IDLE;
  private wpm: number = 0;
  
  // Animation timing
  private lastStateChange: number = Date.now();

  // Sprite properties
  private spriteImage: HTMLImageElement | null = null;
  private frames: number = 4;
  private currentFrame: number = 0;
  private scale: string = 'large';
  
  // To handle the bouncing effect on TYPING
  private typingFrameAlternate: boolean = false;
  private lastTypingFrameSwitch: number = 0;
  private onDimensionsChange?: (width: number, height: number) => void;

  constructor(canvas: HTMLCanvasElement, onDimensionsChange?: (width: number, height: number) => void) {
    this.canvas = canvas;
    this.onDimensionsChange = onDimensionsChange;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error("Failed to get 2D context");
    this.ctx = ctx;
    
    // Set initial size
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Load Sprite
    this.loadSprites();

    // Start render loop
    requestAnimationFrame(() => this.render());
  }

  private loadSprites(animalId: string = 'dog') {
    const img = new Image();
    img.src = new URL(`../assets/animals/${animalId}/spritesheet.png`, import.meta.url).href;
    img.onload = () => {
      this.spriteImage = img;
      this.updateDimensions();
    };
  }

  public setAnimal(animalId: string) {
    this.loadSprites(animalId);
  }

  public setScale(scale: string) {
    this.scale = scale;
    this.updateDimensions();
  }

  private updateDimensions() {
    if (!this.spriteImage || this.spriteImage.width === 0) return;
    
    let targetWidth = 300;
    if (this.scale === 'medium') targetWidth = 150;
    else if (this.scale === 'small') targetWidth = 100;

    const frameWidth = this.spriteImage.width / this.frames;
    const frameHeight = this.spriteImage.height;
    const aspectRatio = frameWidth / frameHeight;
    const targetHeight = targetWidth / aspectRatio;

    if (this.onDimensionsChange) {
      this.onDimensionsChange(targetWidth, targetHeight);
    }
  }

  public handleKeystroke(wpm: number) {
    this.wpm = wpm;
    this.lastStateChange = Date.now();
    
    if (this.wpm > 60) {
      this.state = AnimationState.AGGRESSIVE;
    } else {
      this.state = AnimationState.TYPING;
    }
  }

  private resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }



  public checkHit(x: number, y: number): boolean {
    const { width, height } = this.canvas;
    const petCenterX = width / 2;
    const petCenterY = height - 150;
    
    // Very simple distance check for the pet body radius (50)
    // We pad it a bit so it's easier to grab
    const dist = Math.sqrt(Math.pow(x - petCenterX, 2) + Math.pow(y - petCenterY, 2));
    return dist < 60;
  }

  private updateState() {
    const timeSinceLastKey = Date.now() - this.lastStateChange;
    
    // Decay state if not typing
    if (timeSinceLastKey > 1000) {
      this.state = AnimationState.IDLE;
      this.wpm = 0;
    } else if (this.state === AnimationState.AGGRESSIVE && timeSinceLastKey > 500) {
      this.state = AnimationState.TYPING;
    }

    // Determine current frame based on state
    switch (this.state) {
      case AnimationState.IDLE:
        this.currentFrame = 0;
        break;
      case AnimationState.STARTING:
        this.currentFrame = 1;
        break;
      case AnimationState.TYPING:
        // Alternate between frame 1 and 2 rapidly
        if (Date.now() - this.lastTypingFrameSwitch > 150) {
          this.typingFrameAlternate = !this.typingFrameAlternate;
          this.lastTypingFrameSwitch = Date.now();
        }
        this.currentFrame = this.typingFrameAlternate ? 2 : 1;
        break;
      case AnimationState.AGGRESSIVE:
        this.currentFrame = 3;
        break;
    }
  }

  private render() {
    this.updateState();

    const { width, height } = this.canvas;
    
    // Clear canvas
    this.ctx.clearRect(0, 0, width, height);

    // If sprite is loaded, draw it!
    if (this.spriteImage && this.spriteImage.width > 0) {
      const frameWidth = this.spriteImage.width / this.frames;
      const frameHeight = this.spriteImage.height;
      
      let targetWidth = 300;
      if (this.scale === 'medium') targetWidth = 150;
      else if (this.scale === 'small') targetWidth = 100;
      
      const aspectRatio = frameWidth / frameHeight;
      const targetHeight = targetWidth / aspectRatio;

      let drawX = (width - targetWidth) / 2;
      let drawY = 0; // Draw exactly at the top of the canvas since window perfectly hugs it

      // Add shake effect for aggressive typing
      if (this.state === AnimationState.AGGRESSIVE) {
        drawX += Math.random() * 8 - 4;
        drawY += Math.random() * 8 - 4;
      }

      this.ctx.drawImage(
        this.spriteImage,
        this.currentFrame * frameWidth, 0, // Source X, Y
        frameWidth, frameHeight,           // Source W, H
        drawX, drawY,                      // Dest X, Y
        targetWidth, targetHeight          // Dest W, H
      );
    } else {
      // Fallback placeholder if image not loaded yet
      this.ctx.fillStyle = '#ff9999';
      this.ctx.beginPath();
      this.ctx.arc(width / 2, height / 2, 50, 0, Math.PI * 2);
      this.ctx.fill();
    }

    requestAnimationFrame(() => this.render());
  }
}
