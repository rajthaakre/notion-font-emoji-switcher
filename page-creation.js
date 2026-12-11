let queued = Promise.resolve();

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const tab = sender.tab;
  const type = message?.type;
  if (!tab || sender.frameId !== 0 || !type?.startsWith("notion-type:creation-")) return;

  const key = id => "new-page-from-" + id;
  const ownKey = key(tab.id);

  async function handle() {
    if (type === "notion-type:creation-mark") {
      await chrome.storage.session.set({ [ownKey]: { id: message.id, expires: Date.now() + 12000 } });
      return true;
    }
    if (type === "notion-type:creation-clear") {
      await chrome.storage.session.remove(ownKey);
      return true;
    }
    if (type !== "notion-type:creation-claim" || !/^[a-f0-9]{32}$/.test(message.id)) return false;

    const keys = [ownKey];
    if (typeof tab.openerTabId === "number") keys.push(key(tab.openerTabId));
    const pending = await chrome.storage.session.get(keys);
    const matching = keys.find(candidate =>
      pending[candidate]?.expires >= Date.now() && pending[candidate].id !== message.id
    );
    if (!matching) return false;
    await chrome.storage.session.remove(matching);
    return true;
  }

  const result = queued.then(handle);
  queued = result.catch(() => false);
  queued.then(reply);
  return true;
});
