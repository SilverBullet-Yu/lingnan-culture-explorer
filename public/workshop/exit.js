// 主站只传回站内锚点；保留父页查询参数，避免退出时重载丢失视角和选项。
export function setupWorkshopExit(link, syncState, host = window) {
  const entry = host.frameElement?.dataset;
  if (entry?.return?.startsWith("#")) {
    link.href = host.parent.location.href.split("#")[0] + entry.return;
    link.textContent = "← " + (entry.returnLabel || "返回地图");
  }
  const dialog = host.document.getElementById('exit-workshop');
  link.addEventListener('click', (event) => {
    if (!['saving', 'syncing', 'failed'].includes(syncState())) return;
    event.preventDefault();
    if (dialog.open) return;
    dialog.returnValue = 'cancel';
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'accept') host.top.location.assign(link.href);
    else link.focus();
  });
}
