const imageInput = document.getElementById("imageInput");
const imageBtn = document.getElementById("imageBtn");

// Open the file picker
imageBtn.addEventListener("click", () => {
    imageInput.click();
});

// Upload automatically after the user selects an image
imageInput.addEventListener("change", async () => {
    if (imageInput.files.length === 0) return;

    const formData = new FormData();
    formData.append("image", imageInput.files[0]);

    const response = await fetch("http://localhost:5000/upload", {
        method: "POST",
        body: formData
    });

    const data = await response.json();

    console.log(data.url);
});