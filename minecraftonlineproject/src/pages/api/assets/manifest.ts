import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Get asset manifest
  const manifest = {
    version: '1.21.11',
    assets: {
      textures: {
        blocks: {
          url: '/assets/minecraft/textures/blocks/',
          count: 1500,
          size: '120MB',
        },
        items: {
          url: '/assets/minecraft/textures/items/',
          count: 600,
          size: '45MB',
        },
      },
      models: {
        url: '/assets/minecraft/models/',
        count: 2000,
        size: '85MB',
      },
      sounds: {
        url: '/assets/minecraft/sounds/',
        count: 800,
        size: '250MB',
      },
    },
    renderEngine: {
      supported: ['webgpu', 'webgl2'],
      recommended: 'webgpu',
    },
  };

  res.status(200).json(manifest);
}
