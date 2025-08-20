import os
import uuid
import asyncio
import threading
from datetime import datetime
from flask import Blueprint, jsonify, request, send_file
import google.generativeai as genai
from src.models.batch_job import BatchJob, db

image_bp = Blueprint('image', __name__)

# Global storage for batch jobs (in production, use Redis or database)
batch_jobs = {}

def configure_gemini_api():
    """Configure Gemini API with the provided API key"""
    api_key = os.environ.get('GEMINI_API_KEY')
    if not api_key:
        raise ValueError("GEMINI_API_KEY environment variable is required")
    genai.configure(api_key=api_key)

def generate_single_image(prompt, job_id, image_index):
    """Generate a single image using Gemini API"""
    try:
        configure_gemini_api()
        
        # Use Imagen 3 model for image generation
        model = genai.GenerativeModel('imagen-3.0-generate-001')
        
        # Generate image with proper prompt formatting
        response = model.generate_content([
            f"Generate a high-quality image: {prompt}"
        ])
        
        # Create images directory if it doesn't exist
        images_dir = os.path.join(os.path.dirname(__file__), '..', 'static', 'images')
        os.makedirs(images_dir, exist_ok=True)
        
        # Save image with unique filename
        image_filename = f"{job_id}_{image_index}_{uuid.uuid4().hex[:8]}.png"
        image_path = os.path.join(images_dir, image_filename)
        
        # Save the generated image
        if response and hasattr(response, 'parts') and response.parts:
            # Check if the response contains image data
            for part in response.parts:
                if hasattr(part, 'inline_data') and part.inline_data:
                    # Extract and save image data
                    import base64
                    image_data = base64.b64decode(part.inline_data.data)
                    with open(image_path, 'wb') as f:
                        f.write(image_data)
                    break
            else:
                # If no image data found, create a placeholder
                return {
                    'success': False,
                    'error': 'No image data in response',
                    'prompt': prompt,
                    'index': image_index
                }
        else:
            return {
                'success': False,
                'error': 'Invalid response from Gemini API',
                'prompt': prompt,
                'index': image_index
            }
        
        return {
            'success': True,
            'image_path': image_filename,
            'prompt': prompt,
            'index': image_index
        }
    except Exception as e:
        return {
            'success': False,
            'error': str(e),
            'prompt': prompt,
            'index': image_index
        }

def process_batch_job(job_id, prompts):
    """Process a batch of image generation requests"""
    batch_jobs[job_id]['status'] = 'processing'
    batch_jobs[job_id]['started_at'] = datetime.now()
    
    results = []
    
    for i, prompt in enumerate(prompts):
        # Update progress
        batch_jobs[job_id]['progress'] = (i / len(prompts)) * 100
        batch_jobs[job_id]['current_prompt'] = prompt
        
        # Generate image
        result = generate_single_image(prompt, job_id, i)
        results.append(result)
        
        # Update results in batch job
        batch_jobs[job_id]['results'] = results
        batch_jobs[job_id]['completed_count'] = len([r for r in results if r['success']])
        batch_jobs[job_id]['failed_count'] = len([r for r in results if not r['success']])
    
    # Mark as completed
    batch_jobs[job_id]['status'] = 'completed'
    batch_jobs[job_id]['progress'] = 100
    batch_jobs[job_id]['completed_at'] = datetime.now()

@image_bp.route('/generate-batch', methods=['POST'])
def generate_batch():
    """Start a batch image generation job"""
    try:
        data = request.json
        prompts = data.get('prompts', [])
        
        # Validate input
        if not prompts:
            return jsonify({'error': 'No prompts provided'}), 400
        
        if len(prompts) > 10:
            return jsonify({'error': 'Maximum 10 prompts allowed'}), 400
        
        # Validate that all prompts are non-empty strings
        for i, prompt in enumerate(prompts):
            if not isinstance(prompt, str) or not prompt.strip():
                return jsonify({'error': f'Prompt {i+1} is empty or invalid'}), 400
        
        # Create batch job
        job_id = str(uuid.uuid4())
        batch_jobs[job_id] = {
            'id': job_id,
            'status': 'queued',
            'prompts': prompts,
            'total_count': len(prompts),
            'completed_count': 0,
            'failed_count': 0,
            'progress': 0,
            'results': [],
            'created_at': datetime.now(),
            'started_at': None,
            'completed_at': None,
            'current_prompt': None
        }
        
        # Start processing in background thread
        thread = threading.Thread(target=process_batch_job, args=(job_id, prompts))
        thread.daemon = True
        thread.start()
        
        return jsonify({
            'job_id': job_id,
            'status': 'queued',
            'total_count': len(prompts)
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@image_bp.route('/batch-status/<job_id>', methods=['GET'])
def get_batch_status(job_id):
    """Get the status of a batch job"""
    if job_id not in batch_jobs:
        return jsonify({'error': 'Job not found'}), 404
    
    job = batch_jobs[job_id]
    
    # Convert datetime objects to strings for JSON serialization
    response_data = {
        'id': job['id'],
        'status': job['status'],
        'progress': job['progress'],
        'total_count': job['total_count'],
        'completed_count': job['completed_count'],
        'failed_count': job['failed_count'],
        'current_prompt': job['current_prompt'],
        'created_at': job['created_at'].isoformat() if job['created_at'] else None,
        'started_at': job['started_at'].isoformat() if job['started_at'] else None,
        'completed_at': job['completed_at'].isoformat() if job['completed_at'] else None,
        'results': job['results']
    }
    
    return jsonify(response_data)

@image_bp.route('/download/<image_filename>', methods=['GET'])
def download_image(image_filename):
    """Download a generated image"""
    try:
        images_dir = os.path.join(os.path.dirname(__file__), '..', 'static', 'images')
        image_path = os.path.join(images_dir, image_filename)
        
        if not os.path.exists(image_path):
            return jsonify({'error': 'Image not found'}), 404
        
        return send_file(image_path, as_attachment=True)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@image_bp.route('/jobs', methods=['GET'])
def list_jobs():
    """List all batch jobs"""
    jobs_list = []
    for job_id, job in batch_jobs.items():
        jobs_list.append({
            'id': job['id'],
            'status': job['status'],
            'progress': job['progress'],
            'total_count': job['total_count'],
            'completed_count': job['completed_count'],
            'failed_count': job['failed_count'],
            'created_at': job['created_at'].isoformat() if job['created_at'] else None
        })
    
    # Sort by creation time, newest first
    jobs_list.sort(key=lambda x: x['created_at'], reverse=True)
    
    return jsonify(jobs_list)

