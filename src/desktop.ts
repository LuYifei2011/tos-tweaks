export const desktop = '.view_desktop > .tos-main-apps > .desktop_icons';
export const appWindow = desktop + ' > [class*="x-dialog-"] > .tos-dialog';
export const titleHandle = ':scope > .tos-dialog-menu > .tos-dialog-move';

export function visible(element: Element) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
}

export function blocked() {
  return [...document.querySelectorAll('.x-allapp, .v-modal, .el-message-box__wrapper, .el-dialog__wrapper, :modal')]
    .some(visible);
}
