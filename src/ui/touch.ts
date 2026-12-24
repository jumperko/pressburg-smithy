// iOS pri dlhšom podržaní ukáže ponuku na označený text aj tam, kde ju CSS zakazuje.
// Zastaví ju iba zrušenie dotyku na začiatku. Zruší sa tým aj click a posúvanie, preto ich tu nahrádzame.
const TAP_SLOP = 10; // px, o koľko sa prst smie pohnúť, kým sa zoznam začne posúvať
const FRICTION = 0.996; // spomalenie zotrvačnosti za milisekundu

interface Press {
  id: number;
  button: HTMLButtonElement | null;
  startY: number;
  lastY: number;
  lastTime: number;
  speed: number; // px za ms
  dragging: boolean;
}

export function setupTouch(list: HTMLElement) {
  let press: Press | null = null;
  let glide = 0;

  const end = () => {
    press?.button?.classList.remove('down');
    press = null;
  };
  const find = (event: TouchEvent) => [...event.changedTouches].find((touch) => touch.identifier === press?.id);

  document.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches[0];
    const target = event.target as Element;
    const button = target.closest('button');
    cancelAnimationFrame(glide);
    // Mimo tlačidiel sa zoznam posúva bežne.
    if (list.contains(target) && !button) return;
    if (event.cancelable) event.preventDefault();
    if (press) return;
    press = { id: touch.identifier, button, startY: touch.clientY, lastY: touch.clientY, lastTime: event.timeStamp, speed: 0, dragging: false };
    button?.classList.add('down');
  }, { passive: false });

  document.addEventListener('touchmove', (event) => {
    const touch = find(event);
    if (!press || !touch || !press.button || !list.contains(press.button)) return;
    if (!press.dragging && Math.abs(touch.clientY - press.startY) < TAP_SLOP) return;
    if (press.dragging) {
      const moved = press.lastY - touch.clientY;
      list.scrollTop += moved;
      press.speed = press.speed * 0.4 + (moved / Math.max(event.timeStamp - press.lastTime, 1)) * 0.6;
    }
    press.dragging = true;
    press.button.classList.remove('down');
    press.lastY = touch.clientY;
    press.lastTime = event.timeStamp;
  }, { passive: true });

  document.addEventListener('touchend', (event) => {
    const touch = find(event);
    if (!press || !touch) return;
    const { button, dragging, speed, lastTime } = press;
    end();
    if (dragging) {
      if (event.timeStamp - lastTime < 60) slide(speed);
    } else if (button?.isConnected && button.contains(document.elementFromPoint(touch.clientX, touch.clientY))) {
      button.click();
    }
  });
  document.addEventListener('touchcancel', (event) => {
    if (find(event)) end();
  });

  function slide(speed: number) {
    let last = performance.now();
    let position = list.scrollTop;
    const step = (now: number) => {
      const time = Math.max(now - last, 0);
      last = now;
      position += speed * time;
      speed *= FRICTION ** time;
      list.scrollTop = position;
      if (Math.abs(speed) > 0.02 && Math.abs(list.scrollTop - position) < 2) glide = requestAnimationFrame(step);
    };
    glide = requestAnimationFrame(step);
  }
}
