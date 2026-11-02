import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import cloudinary
import cloudinary.uploader
import traceback

# Load environment variables
load_dotenv()

# Configure Cloudinary

cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
    secure=True
)

app = Flask(__name__)

CORS(app, origins=[
    'http://127.0.0.1:5500',
    'https://nexconversa.vercel.app'
])

@app.route("/upload", methods=["POST"])
def upload():

    # Check if an image was sent
    if "image" not in request.files:
        return jsonify({
            "success": False,
            "message": "No image provided."
        }), 400

    image = request.files["image"]

    # Check if a file was actually selected
    if image.filename == "":
        return jsonify({
            "success": False,
            "message": "No image selected."
        }), 400

    try:
        # Upload directly from memory
        result = cloudinary.uploader.upload(image)

        return jsonify({
            "success": True,
            "url": result["secure_url"]
        })

    except Exception as e:
        traceback.print_exception()
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500


if __name__ == "__main__":
    app.run(debug=True)