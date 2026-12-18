export async function requestJson(path, options = {}) {
  const method = options.method || 'GET';
  const init = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  };
  if (options.body !== undefined) {
    init.body = JSON.stringify(options.body);
  }
  const resp = await fetch(path, init);
  const text = await resp.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!resp.ok) {
    const msg = (data && (data.error || data.message)) || ('请求失败 HTTP ' + resp.status);
    throw new Error(msg);
  }
  return data;
}

export async function uploadForm(path, formData) {
  const resp = await fetch(path, { method: 'POST', body: formData });
  const text = await resp.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!resp.ok) {
    const msg = (data && (data.error || data.message)) || ('请求失败 HTTP ' + resp.status);
    throw new Error(msg);
  }
  return data;
}
