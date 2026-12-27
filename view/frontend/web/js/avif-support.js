define([], function () {
    'use strict';

    const avifImage = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';
    let result = null;
    const callbacks = [];

    const detect = function (callback) {
        if (result !== null) {
            callback(result);
            return;
        }

        callbacks.push(callback);
        if (callbacks.length > 1) {
            return;
        }

        const finish = function (supported) {
            result = supported;
            callbacks.splice(0).forEach(function (pending) {
                pending(supported);
            });
        };

        const image = new Image();
        image.onload = function () {
            finish(image.width > 0 && image.height > 0);
        };
        image.onerror = function () {
            finish(false);
        };
        image.src = avifImage;
    };

    return {
        load: function (name, req, onload) {
            detect(onload);
        }
    };
});
