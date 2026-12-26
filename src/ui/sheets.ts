// Jednotlivé snímky pre CSS. Každá je samostatný obrázok: výrez zo spoločného pásu Safari na iPhone
// pri niektorých veľkostiach zaokrúhlil a bolo vidno kus susednej snímky.
import clients from '../assets/grafika/clients.svg?raw';
import icons from '../assets/grafika/icons.svg?raw';
import people from '../assets/grafika/people.svg?raw';
import workpieces from '../assets/grafika/workpieces.svg?raw';

/** Pás má v spoločnej skupine jedno <svg y="…"> na snímku, pozri sheet() v tools/grafika/svg.mjs. */
function split(sheet: string) {
  const [head, ...frames] = sheet.trim().replace(/<\/g><\/svg>$/, '').split(/(?=<svg y=)/);
  const group = head.slice(head.indexOf('<g'));
  return frames.map((frame) => {
    const image = frame.replace(/^<svg y="\d+"/, '<svg xmlns="http://www.w3.org/2000/svg"').replace('>', `>${group}`).replace(/<\/svg>$/, '</g></svg>');
    return `url("data:image/svg+xml,${encodeURIComponent(image)}")`;
  });
}
const sheets = { clients: split(clients), icons: split(icons), people: split(people), workpieces: split(workpieces) };

/** CSS ju použije ako var(--image). */
export const setFrame = (element: HTMLElement, sheet: keyof typeof sheets, frame: number) => element.style.setProperty('--image', sheets[sheet][frame]);
