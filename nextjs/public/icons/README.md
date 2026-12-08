# PWA Icons

Generate PWA icons from your logo using one of these methods:

## Method 1: Using Online Tool
1. Go to https://www.pwabuilder.com/imageGenerator
2. Upload `/public/logo_vilarian/icon_vilarian.svg`
3. Download generated icons
4. Extract to this folder

## Method 2: Using Sharp (Node.js)
```bash
npm install sharp-cli -g
sharp -i ../logo_vilarian/icon_vilarian.svg -o icon-72x72.png resize 72 72
sharp -i ../logo_vilarian/icon_vilarian.svg -o icon-96x96.png resize 96 96
sharp -i ../logo_vilarian/icon_vilarian.svg -o icon-128x128.png resize 128 128
sharp -i ../logo_vilarian/icon_vilarian.svg -o icon-144x144.png resize 144 144
sharp -i ../logo_vilarian/icon_vilarian.svg -o icon-152x152.png resize 152 152
sharp -i ../logo_vilarian/icon_vilarian.svg -o icon-192x192.png resize 192 192
sharp -i ../logo_vilarian/icon_vilarian.svg -o icon-384x384.png resize 384 384
sharp -i ../logo_vilarian/icon_vilarian.svg -o icon-512x512.png resize 512 512
```

## Required Icon Sizes:
- icon-72x72.png
- icon-96x96.png
- icon-128x128.png
- icon-144x144.png
- icon-152x152.png
- icon-192x192.png (main icon)
- icon-384x384.png
- icon-512x512.png (high-res icon)

All icons should be PNG format with transparent background.
