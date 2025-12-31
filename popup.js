const KEY = 'gemini_local_history';

document.getElementById('exportBtn').onclick = () => {
  chrome.storage.local.get({ [KEY]: {} }, (data) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gemini-local-history-${new Date().getTime()}.json`;
    a.click();
  });
};

document.getElementById('importBtn').onclick = () => document.getElementById('fileIn').click();

document.getElementById('fileIn').onchange = (e) => {
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const imported = JSON.parse(event.target.result);
      chrome.storage.local.get({ [KEY]: {} }, (current) => {
        const merged = { ...current[KEY], ...imported[KEY] };
        chrome.storage.local.set({ [KEY]: merged }, () => {
          document.getElementById('status').innerText = "Import Successful!";
          setTimeout(() => location.reload(), 1000);
        });
      });
    } catch (err) {
      alert("Error: Invalid JSON file.");
    }
  };
  reader.readAsText(e.target.files[0]);
};