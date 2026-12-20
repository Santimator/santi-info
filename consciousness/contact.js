// Isolate the dialog from the library's search form styles and event handlers.
(() => {
  const host = document.createElement('library-contact');
  const root = host.attachShadow({mode: 'open'});
  root.innerHTML = `
    <style>
      *{box-sizing:border-box}
      button,select,input,textarea{font:inherit;color:inherit}
      button{cursor:pointer;border:0;background:none}
      button:focus-visible,select:focus,input:focus,textarea:focus{outline:2px solid #399e90;outline-offset:2px}
      #open{padding:5px 10px;margin-left:12px;border:1px solid #83b9b8;border-radius:20px;
        font:600 13px system-ui;letter-spacing:0;color:#d9fff6;background:#102a36}
      #open:hover{background:#21535c}
      dialog{color:#102a36;background:#faf9f5;border:0;border-radius:16px;padding:24px;
        width:min(460px,94vw);max-height:92dvh;font:16px/1.45 system-ui;text-align:left;
        text-transform:none;letter-spacing:normal;box-shadow:0 12px 50px #06141c50}
      dialog::backdrop{background:#04181fc2}
      h2{font:normal 30px Georgia,serif;margin:0 0 18px}
      #close{float:right;font-size:26px;line-height:32px;width:36px}
      label:not([hidden]){display:block;font-weight:600;font-size:14px;margin-top:12px}
      select,input,textarea{display:block;width:100%;padding:10px;border-radius:6px;border:1px solid #aebfbe;
        background:white;font:400 16px/1.35 system-ui;margin-top:5px}
      textarea{resize:vertical}
      p{font-size:13px;color:#425c62;margin:12px 0}
      #send{padding:12px;background:#12675f;border-radius:7px;color:white;width:100%;font-weight:600}
      #send:disabled{opacity:.55;cursor:default}
      #notice{font-size:15px;margin-top:10px;color:#853c23}
      #notice:empty{margin:0}
      form[hidden]+#notice{color:#12675f}
      @media(max-width:389px){#open{display:block;margin:10px 0 0}dialog{padding:16px}}
    </style>
    <button id="open" aria-haspopup="dialog">Contact</button>
    <dialog aria-labelledby="heading">
      <button id="close" aria-label="Close dialog">×</button>
      <h2 id="heading">Contact the library</h2>
      <form method="post">
        <label>What would you like to do?
          <select name="category">
            <option value="suggest">Suggest a source</option>
            <option value="review">Request a review</option>
          </select>
        </label>
        <label><span id="ref"></span><input name="reference" maxlength="700" required></label>
        <label><span id="prompt"></span><textarea rows="4" name="message" maxlength="2500" required></textarea></label>
        <label>Your email (optional, for a reply)<input type="email" name="reply" autocomplete="email" maxlength="254"></label>
        <label hidden>Company<input name="company" tabindex="-1" autocomplete="off"></label>
        <p>Your message goes privately to the editor. Please leave out personal medical details.</p>
        <button id="send" disabled>Send message</button>
      </form>
      <div id="notice" role="status"></div>
    </dialog>`;
  (document.querySelector('header .brand') || document.querySelector('footer')).append(host);
  const el = selector => root.querySelector(selector);
  const dialog = el('dialog'), form = el('form'), send = el('#send'), notice = el('#notice');
  const fields = form.elements;
  function labels() {
    const review = fields.category.value === 'review';
    el('#ref').textContent = review ? 'Which reference should we review?' : 'Source title, DOI or link';
    fields.reference.placeholder = review ? 'Paste the title or link' : 'Paper, dataset or case collection';
    el('#prompt').textContent = review ? 'What should we reconsider, and why?' : 'What does this source add?';
    fields.message.placeholder = review ? 'For example, its evidence rating, topic or methods' : 'Briefly describe the research and its relevance';
  }
  labels();
  fields.category.onchange = labels;
  const unavailable = 'The contact form is temporarily unavailable. Please try again later.';
  let busy = false;
  el('#close').onclick = () => dialog.close();
  el('#open').onclick = async () => {
    dialog.showModal();
    if (busy) return;
    busy = true;
    form.hidden = false;
    send.disabled = true;
    notice.textContent = 'Checking availability…';
    try {
      const result = await fetch('/api/contact', {cache:'no-store',signal:AbortSignal.timeout(10000)});
      send.disabled = result.status !== 204;
      notice.textContent = send.disabled ? unavailable : '';
    } catch { notice.textContent = unavailable; }
    finally { busy = false; }
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy || send.disabled) return;
    if (!fields.reference.value.trim() || !fields.message.value.trim()) {
      notice.textContent = 'Please include a reference and a message.';
      return;
    }
    const body = JSON.stringify(Object.fromEntries(new FormData(form)));
    busy = true;
    for (const field of form.elements) field.disabled = true;
    notice.textContent = 'Sending…';
    try {
      const result = await fetch('/api/contact', {
        method:'POST', headers:{'Content-Type':'application/json'}, body, signal:AbortSignal.timeout(20000)
      });
      if (result.status === 204) {
        form.reset();
        labels();
        form.hidden = true;
        notice.textContent = 'Thank you. Your message has been sent to the editor.';
        el('#close').focus();
      } else if (result.status === 429) {
        notice.textContent = 'Too many requests. Please wait a minute and try again.';
      } else if (result.status === 400) {
        notice.textContent = 'Please check the reference, message and email address.';
      } else notice.textContent = unavailable;
    } catch { notice.textContent = 'We could not confirm delivery. Your draft is still here.'; }
    finally {
      busy = false;
      for (const field of form.elements) field.disabled = false;
    }
  };
})();
