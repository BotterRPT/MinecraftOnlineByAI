import type { NextApiRequest, NextApiResponse } from 'next';

interface ModInfo {
  modId: string;
  name: string;
  version: string;
  authors: string[];
  description: string;
  category: string;
  minecraftVersion: string;
  fabricVersion: string;
  downloadUrl: string;
  verified: boolean;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === 'GET') {
    // Return list of curated optimization mods
    const curateMods: ModInfo[] = [
      {
        modId: 'sodium',
        name: 'Sodium',
        version: '0.5.11',
        authors: ['CaffeineMC'],
        description: 'Performance rendering engine replacement',
        category: 'Optimization',
        minecraftVersion: '1.21.11',
        fabricVersion: '0.100.0+1.21.1',
        downloadUrl: '/mods/sodium-0.5.11.jar',
        verified: true,
      },
      {
        modId: 'lithium',
        name: 'Lithium',
        version: '0.13.2',
        authors: ['CaffeineMC'],
        description: 'General purpose optimization mod',
        category: 'Optimization',
        minecraftVersion: '1.21.11',
        fabricVersion: '0.100.0+1.21.1',
        downloadUrl: '/mods/lithium-0.13.2.jar',
        verified: true,
      },
      {
        modId: 'phosphor',
        name: 'Phosphor',
        version: '0.2.0',
        authors: ['CaffeineMC'],
        description: 'Lighting engine optimization',
        category: 'Optimization',
        minecraftVersion: '1.21.11',
        fabricVersion: '0.100.0+1.21.1',
        downloadUrl: '/mods/phosphor-0.2.0.jar',
        verified: true,
      },
      {
        modId: 'ferritecore',
        name: 'FerriteCore',
        version: '6.0.0',
        authors: ['malte0811'],
        description: 'Memory usage optimization',
        category: 'Optimization',
        minecraftVersion: '1.21.11',
        fabricVersion: '0.100.0+1.21.1',
        downloadUrl: '/mods/ferritecore-6.0.0.jar',
        verified: true,
      },
    ];

    res.status(200).json({
      mods: curateMods,
      totalMods: curateMods.length,
      version: '1.21.11',
    });
  } else if (req.method === 'POST') {
    // Validate and install a mod
    const { modId, jarData } = req.body;

    // Basic validation
    if (!modId || !jarData) {
      return res.status(400).json({ error: 'Missing modId or jarData' });
    }

    // Simulate validation
    const isValid = true;

    if (isValid) {
      res.status(200).json({
        success: true,
        modId,
        message: 'Mod validated and ready for injection',
        timestamp: new Date().toISOString(),
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Mod validation failed',
      });
    }
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}
