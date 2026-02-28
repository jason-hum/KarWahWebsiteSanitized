import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const brandsDir = path.join(process.cwd(), 'public', 'brands');

    // Check if directory exists
    if (!fs.existsSync(brandsDir)) {
      return NextResponse.json({ brands: [] });
    }

    // Read all files in the brands directory
    const files = fs.readdirSync(brandsDir);

    // Filter for image files and create brand objects
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.svg', '.webp'];
    const brands = files
      .filter(file => {
        const ext = path.extname(file).toLowerCase();
        return imageExtensions.includes(ext);
      })
      .map(file => {
        const name = path.parse(file).name;
        return {
          src: `/brands/${file}`,
          alt: name.replace(/[-_]/g, ' '),
        };
      })
      .sort((a, b) => a.alt.localeCompare(b.alt)); // Sort alphabetically

    return NextResponse.json({ brands });
  } catch (error) {
    console.error('Error reading brands directory:', error);
    return NextResponse.json({ brands: [] }, { status: 500 });
  }
}
