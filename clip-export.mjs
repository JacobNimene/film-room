export const canExportClips = typeof MediaRecorder !== 'undefined' && 'captureStream' in HTMLVideoElement.prototype && MediaRecorder.isTypeSupported('video/webm');
export function waitForVideo(video, event, signal) {
    return new Promise((resolve, reject)=>{
        signal.throwIfAborted();
        const cleanup = ()=>{
            video.removeEventListener(event, ready);
            video.removeEventListener('error', fail);
            signal.removeEventListener('abort', cancel);
        };
        const ready = ()=>{
            cleanup();
            resolve();
        };
        const fail = ()=>{
            cleanup();
            reject(new Error('The selected footage could not be read.'));
        };
        const cancel = ()=>{
            cleanup();
            reject(signal.reason);
        };
        video.addEventListener(event, ready);
        video.addEventListener('error', fail);
        signal.addEventListener('abort', cancel);
    });
}
export async function exportClip(file, clip, cancellation) {
    if (!canExportClips) throw new Error('Clip export requires a browser with WebM recording, such as Chrome or Edge.');
    const signal = AbortSignal.any([
        cancellation,
        AbortSignal.timeout(Math.min(2147483647, Math.ceil((clip.end - clip.start + 30) * 1000)))
    ]);
    signal.throwIfAborted();
    const source = URL.createObjectURL(file);
    const player = document.createElement('video');
    player.preload = 'auto';
    player.muted = true;
    player.playsInline = true;
    let stream;
    let recorder;
    try {
        const loaded = waitForVideo(player, 'loadeddata', signal);
        player.src = source;
        await loaded;
        if (clip.start > 0) {
            const positioned = waitForVideo(player, 'seeked', signal);
            player.currentTime = clip.start;
            await positioned;
        }
        stream = player.captureStream();
        if (!stream.getVideoTracks().length) throw new Error('This browser could not capture the selected video track.');
        recorder = new MediaRecorder(stream, {
            mimeType: 'video/webm'
        });
        const recording = recorder;
        return await new Promise((resolve, reject)=>{
            const chunks = [];
            const clean = ()=>{
                player.removeEventListener('timeupdate', checkEnd);
                player.removeEventListener('ended', stop);
                player.removeEventListener('error', fail);
                signal.removeEventListener('abort', cancel);
            };
            const stop = ()=>{
                if (recording.state !== 'recording') return;
                recording.stop();
                player.pause();
            };
            const checkEnd = ()=>{
                if (player.currentTime >= clip.end) stop();
            };
            const fail = ()=>{
                clean();
                reject(new Error('Playback stopped while exporting the clip.'));
            };
            const cancel = ()=>{
                clean();
                reject(signal.reason);
            };
            recording.ondataavailable = (event)=>{
                if (event.data.size) chunks.push(event.data);
            };
            recording.onerror = fail;
            recording.onstop = ()=>{
                clean();
                if (chunks.length) resolve(new Blob(chunks, {
                    type: 'video/webm'
                }));
                else reject(new Error('The recorder returned an empty clip.'));
            };
            player.addEventListener('timeupdate', checkEnd);
            player.addEventListener('ended', stop);
            player.addEventListener('error', fail);
            signal.addEventListener('abort', cancel);
            try {
                recording.start(1000);
                void player.play().catch(fail);
            } catch (error) {
                clean();
                reject(error);
            }
        });
    } finally{
        if (recorder?.state === 'recording') {
            recorder.onstop = null;
            recorder.stop();
        }
        player.pause();
        stream?.getTracks().forEach((track)=>track.stop());
        player.removeAttribute('src');
        player.load();
        URL.revokeObjectURL(source);
    }
}
