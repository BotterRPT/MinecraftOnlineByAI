/**
 * Render Engine
 * Handles WebGL2 and WebGPU rendering pipeline
 */

export class RenderEngine {
  private canvas: HTMLCanvasElement;
  private renderType: 'webgl2' | 'webgpu';
  private gl: WebGLRenderingContext | null = null;
  private gpuDevice: GPUDevice | null = null;
  private commandEncoder: GPUCommandEncoder | null = null;

  constructor(canvas: HTMLCanvasElement, renderType: 'webgl2' | 'webgpu') {
    this.canvas = canvas;
    this.renderType = renderType;
    this.setupCanvas();
  }

  /**
   * Setup canvas with proper sizing and pixel ratio
   */
  private setupCanvas(): void {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();

    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;

    // Handle resize
    window.addEventListener('resize', () => {
      const newRect = this.canvas.getBoundingClientRect();
      this.canvas.width = newRect.width * dpr;
      this.canvas.height = newRect.height * dpr;
    });
  }

  /**
   * Initialize render engine
   */
  async initialize(): Promise<void> {
    try {
      if (this.renderType === 'webgpu') {
        await this.initializeWebGPU();
      } else {
        await this.initializeWebGL2();
      }
      console.log(`[Render Engine] Initialized with ${this.renderType}`);
    } catch (error) {
      console.error('[Render Engine] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Initialize WebGPU rendering
   */
  private async initializeWebGPU(): Promise<void> {
    if (!navigator.gpu) {
      throw new Error('WebGPU not supported');
    }

    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      throw new Error('Failed to get GPU adapter');
    }

    this.gpuDevice = await adapter.requestDevice();

    // Setup canvas context
    const context = this.canvas.getContext('webgpu') as GPUCanvasContext;
    if (!context) {
      throw new Error('Failed to get WebGPU context');
    }

    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({
      device: this.gpuDevice,
      format: format,
      alphaMode: 'opaque',
    });

    console.log('[Render Engine] WebGPU initialized successfully');
  }

  /**
   * Initialize WebGL2 rendering
   */
  private async initializeWebGL2(): Promise<void> {
    const gl = this.canvas.getContext('webgl2', {
      antialias: true,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      throw new Error('Failed to get WebGL2 context');
    }

    this.gl = gl;

    // Enable extensions
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float');
    gl.getExtension('OES_texture_float_linear');
    gl.getExtension('WEBGL_depth_texture');

    // Setup viewport
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0.1, 0.1, 0.1, 1.0);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);

    console.log('[Render Engine] WebGL2 initialized successfully');
  }

  /**
   * Render a single frame
   */
  async render(): Promise<void> {
    if (this.renderType === 'webgpu') {
      this.renderWebGPU();
    } else {
      this.renderWebGL2();
    }
  }

  /**
   * Render frame with WebGL2
   */
  private renderWebGL2(): void {
    if (!this.gl) return;

    const gl = this.gl;

    // Clear screen
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Render placeholder: simple colored square
    this.renderPlaceholderGeometry();
  }

  /**
   * Render frame with WebGPU
   */
  private renderWebGPU(): void {
    if (!this.gpuDevice) return;

    const device = this.gpuDevice;
    const context = this.canvas.getContext('webgpu') as GPUCanvasContext;

    if (!context) return;

    // Create command encoder
    const encoder = device.createCommandEncoder();

    // Begin render pass
    const textureView = context.getCurrentTexture().createView();
    const renderPass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: textureView,
          clearValue: { r: 0.1, g: 0.1, b: 0.1, a: 1 },
          loadOp: 'clear',
          storeOp: 'store',
        },
      ],
    });

    renderPass.end();

    // Submit command buffer
    const commandBuffer = encoder.finish();
    device.queue.submit([commandBuffer]);
  }

  /**
   * Placeholder geometry rendering
   */
  private renderPlaceholderGeometry(): void {
    if (!this.gl) return;

    const gl = this.gl;

    // This is a placeholder - in production would render actual Minecraft geometry
    // For now, just render a simple gradient background
    const vertices = [
      -1.0, -1.0, 0.0,
       1.0, -1.0, 0.0,
       1.0,  1.0, 0.0,
      -1.0,  1.0, 0.0,
    ];

    const indices = [0, 1, 2, 0, 2, 3];

    try {
      // Create buffers
      const positionBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

      const indexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

      // Simple shader program (placeholder)
      const vertexShaderSource = `
        attribute vec3 position;
        void main() {
          gl_Position = vec4(position, 1.0);
        }
      `;

      const fragmentShaderSource = `
        precision mediump float;
        void main() {
          gl_FragColor = vec4(0.1, 0.5, 0.2, 1.0);
        }
      `;

      const vertexShader = gl.createShader(gl.VERTEX_SHADER);
      if (vertexShader) {
        gl.shaderSource(vertexShader, vertexShaderSource);
        gl.compileShader(vertexShader);
      }

      const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
      if (fragmentShader) {
        gl.shaderSource(fragmentShader, fragmentShaderSource);
        gl.compileShader(fragmentShader);
      }

      // Link program
      if (vertexShader && fragmentShader) {
        const program = gl.createProgram();
        if (program) {
          gl.attachShader(program, vertexShader);
          gl.attachShader(program, fragmentShader);
          gl.linkProgram(program);
          gl.useProgram(program);

          gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
        }
      }
    } catch (error) {
      console.warn('[Render Engine] Geometry rendering error:', error);
    }
  }

  /**
   * Get canvas dimensions
   */
  getCanvasDimensions(): { width: number; height: number } {
    return {
      width: this.canvas.width,
      height: this.canvas.height,
    };
  }

  /**
   * Bind texture to render target
   */
  bindTexture(texture: any, slot: number = 0): void {
    if (this.renderType === 'webgl2' && this.gl) {
      this.gl.activeTexture(this.gl.TEXTURE0 + slot);
      this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
    }
  }

  /**
   * Get render engine type
   */
  getRenderType(): 'webgl2' | 'webgpu' {
    return this.renderType;
  }
}
