# Bulk AI Image Generator

A modern web application that generates up to 10 AI images simultaneously using Google's Gemini Imagen 3 model.

## Features

### 🎨 Dual Input Methods
- **Individual Prompts**: 10 separate text areas for detailed prompt entry
- **Bulk Paste**: Paste all prompts at once, one per line (max 10)

### ⚡ Batch Processing
- Generate multiple images simultaneously
- Real-time progress tracking
- Concurrent API calls with rate limiting

### 🖼️ Image Management
- Beautiful image gallery display
- Click-to-download functionality
- Responsive grid layout
- Image preview with hover effects

### 🎯 User Experience
- Modern gradient design
- Smooth animations and transitions
- Mobile-responsive interface
- Progress indicators and status updates

## Technology Stack

### Backend
- **Flask** - Python web framework
- **Google Generative AI** - Imagen 3 integration
- **Flask-CORS** - Cross-origin resource sharing
- **SQLAlchemy** - Database ORM (optional)

### Frontend
- **React** - Modern UI framework
- **Tailwind CSS** - Utility-first styling
- **shadcn/ui** - High-quality components
- **Lucide Icons** - Beautiful icon library
- **Vite** - Fast build tool

## Installation

### Prerequisites
- Python 3.11+
- Node.js 20+
- Google Gemini API key

### Setup Instructions

1. **Clone the repository**
   ```bash
   cd bulk-image-generator
   ```

2. **Backend Setup**
   ```bash
   # Create virtual environment
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   
   # Install dependencies
   pip install -r requirements.txt
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm run build
   cp -r dist/* ../src/static/
   ```

4. **Environment Configuration**
   ```bash
   export GEMINI_API_KEY="your_gemini_api_key_here"
   ```

5. **Run the Application**
   ```bash
   python src/main.py
   ```

   The application will be available at `http://localhost:5001`

## API Endpoints

### POST /api/generate-batch
Start a batch image generation job.

**Request Body:**
```json
{
  "prompts": [
    "A beautiful sunset over mountains",
    "A cute cat playing with yarn",
    "A futuristic city skyline"
  ]
}
```

**Response:**
```json
{
  "job_id": "uuid-string",
  "status": "queued",
  "total_count": 3
}
```

### GET /api/batch-status/{job_id}
Get the status of a batch job.

**Response:**
```json
{
  "id": "uuid-string",
  "status": "processing",
  "progress": 66.7,
  "total_count": 3,
  "completed_count": 2,
  "failed_count": 0,
  "results": [
    {
      "success": true,
      "image_path": "job_id_0_abc123.png",
      "prompt": "A beautiful sunset over mountains",
      "index": 0
    }
  ]
}
```

### GET /api/download/{image_filename}
Download a generated image.

## Usage Guide

### Method 1: Individual Prompts
1. Click on the "Individual Prompts" tab
2. Enter your prompts in the 10 text areas
3. Click "Generate Images"
4. Monitor progress in real-time
5. Download images from the gallery

### Method 2: Bulk Paste
1. Click on the "Bulk Paste" tab
2. Paste your prompts (one per line, max 10)
3. Click "Distribute to Individual Fields"
4. Switch to "Individual Prompts" to verify
5. Click "Generate Images"

## Project Structure

```
bulk-image-generator/
├── src/
│   ├── main.py              # Flask application entry point
│   ├── routes/
│   │   ├── user.py          # User management routes
│   │   └── image_generation.py  # Image generation API
│   ├── models/
│   │   ├── user.py          # User model
│   │   └── batch_job.py     # Batch job model
│   ├── static/              # Built frontend files
│   │   ├── index.html
│   │   └── assets/
│   └── database/
│       └── app.db           # SQLite database
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Main React component
│   │   ├── components/ui/   # UI components
│   │   └── assets/
│   ├── package.json
│   └── vite.config.js
├── requirements.txt         # Python dependencies
├── README.md               # This file
└── venv/                   # Virtual environment
```

## Configuration

### Environment Variables
- `GEMINI_API_KEY` - Your Google Gemini API key (required)
- `FLASK_ENV` - Set to 'development' for debug mode

### API Rate Limiting
The application respects Gemini API rate limits by processing images sequentially within each batch job.

## Deployment

### Local Development
```bash
export GEMINI_API_KEY="your_api_key"
python src/main.py
```

### Production Deployment
1. Set up a production WSGI server (e.g., Gunicorn)
2. Configure environment variables
3. Set up reverse proxy (e.g., Nginx)
4. Enable HTTPS

Example with Gunicorn:
```bash
gunicorn -w 4 -b 0.0.0.0:5000 src.main:app
```

## Troubleshooting

### Common Issues

1. **Import Error with grpc**
   - This is a known issue in some deployment environments
   - Try reinstalling grpcio: `pip install --force-reinstall grpcio`

2. **API Key Not Found**
   - Ensure GEMINI_API_KEY environment variable is set
   - Check that the API key is valid and has Imagen 3 access

3. **CORS Issues**
   - The app includes CORS support for all origins
   - If issues persist, check your browser's developer console

4. **Image Generation Fails**
   - Verify your Gemini API key has Imagen 3 access
   - Check the server logs for detailed error messages
   - Ensure prompts are not empty or too long

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review server logs for error details
3. Ensure all dependencies are correctly installed
4. Verify API key configuration

## Acknowledgments

- Google Gemini API for image generation
- React and Tailwind CSS communities
- shadcn/ui for beautiful components

