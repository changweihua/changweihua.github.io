// 创建一个Web Worker实例
const createWorker = (workerScript: Function) => {
  const blob = new Blob(["(" + workerScript.toString() + ")()"], {
    type: "text/javascript",
  });
  const url = window.URL.createObjectURL(blob);
  return new Worker(url);
};
function useWebWorker(workerScript: Function) {
  const worker = ref(createWorker(workerScript));
  const message = ref(null);
  const error = ref<ErrorEvent | null>(null);
  worker.value.addEventListener('message', (e) => {
    message.value = e.data;
    error.value = null;
  });
  worker.value.addEventListener('error', (e) => {
    message.value = null;
    error.value = e;
  });
  // Worker.postMessage 签名为 (message, transfer)，无 targetOrigin 参数（那是 window.postMessage 的）。
  // oxlint-disable-next-line unicorn/require-post-message-target-origin
  const postMessage = (msg: string | object) => worker.value.postMessage(msg);
  onUnmounted(() => worker.value.terminate());
  return { postMessage, message, error };
}
export default {
  useWebWorker
};
