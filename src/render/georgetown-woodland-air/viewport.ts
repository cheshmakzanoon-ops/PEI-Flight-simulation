type ForestViewport='desktop-1200x760-1x'|'retina-960x608-1.5x';
/** Conservative two-format prototype. No arbitrary resized/aspect ratios. */
export function forestViewportMode(w:number,h:number,p:number):ForestViewport|undefined{
 if(w===1200&&h===760&&p===1)return 'desktop-1200x760-1x';
 if(w===1440&&h===912&&p===1.5)return 'retina-960x608-1.5x';
}
