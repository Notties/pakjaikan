/** What goes with a press does not vanish. A picture of it fades where it was. */
export function leaveBehind(element: HTMLElement) {
  const { left, top, width, height } = element.getBoundingClientRect();
  const shadow = document.createElement("div");
  shadow.className = `${element.className} left-behind`;
  shadow.setAttribute("aria-hidden", "true");
  shadow.toggleAttribute("data-washed", true);
  shadow.append(...Array.from(element.childNodes, (child) => child.cloneNode(true)));
  Object.assign(shadow.style, {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
  const drawn = element.querySelector("canvas");
  if (drawn?.width) shadow.querySelector("canvas")?.getContext("2d")?.drawImage(drawn, 0, 0);
  document.body.append(shadow);
  shadow.addEventListener("animationend", (event) => {
    if (event.target === shadow) shadow.remove();
  });
}
