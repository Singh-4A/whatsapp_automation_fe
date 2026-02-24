const convertToJpg = (file) => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      return resolve(file); // image nahi hai to as it is bhej do
    }

    const img = new Image();
    const reader = new FileReader();

    reader.onload = (e) => {
      img.src = e.target.result;
    };

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error("Conversion failed"));

          const newFile = new File(
            [blob],
            file.name.replace(/\.(png|webp|jpeg)$/i, ".jpg"),
            { type: "image/jpeg" }
          );

          resolve(newFile);
        },
        "image/jpeg",
        0.9 // quality (0.1 - 1)
      );
    };

    reader.readAsDataURL(file);
  });
};

 export default convertToJpg