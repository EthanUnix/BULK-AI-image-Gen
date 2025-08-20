import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Textarea } from '@/components/ui/textarea.jsx'
import { Progress } from '@/components/ui/progress.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Loader2, Download, Image as ImageIcon, Sparkles, AlertCircle, Copy, FileText } from 'lucide-react'
import './App.css'

function App() {
  const [prompts, setPrompts] = useState(Array(10).fill(''))
  const [bulkPrompts, setBulkPrompts] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [currentJob, setCurrentJob] = useState(null)
  const [jobStatus, setJobStatus] = useState(null)
  const [generatedImages, setGeneratedImages] = useState([])
  const [error, setError] = useState(null)

  // Poll job status when generating
  useEffect(() => {
    let interval
    if (currentJob && isGenerating) {
      interval = setInterval(async () => {
        try {
          const response = await fetch(`/api/batch-status/${currentJob}`)
          const status = await response.json()
          setJobStatus(status)
          
          if (status.status === 'completed') {
            setIsGenerating(false)
            setGeneratedImages(status.results.filter(r => r.success))
            clearInterval(interval)
          } else if (status.status === 'failed') {
            setIsGenerating(false)
            setError('Batch job failed')
            clearInterval(interval)
          }
        } catch (err) {
          console.error('Error polling status:', err)
        }
      }, 2000)
    }
    
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [currentJob, isGenerating])

  const handlePromptChange = (index, value) => {
    const newPrompts = [...prompts]
    newPrompts[index] = value
    setPrompts(newPrompts)
  }

  const handleBulkPaste = () => {
    const lines = bulkPrompts.split('\n').filter(line => line.trim() !== '').slice(0, 10)
    const newPrompts = Array(10).fill('')
    lines.forEach((line, index) => {
      if (index < 10) {
        newPrompts[index] = line.trim()
      }
    })
    setPrompts(newPrompts)
    setBulkPrompts('')
  }

  const handleGenerate = async () => {
    const validPrompts = prompts.filter(p => p.trim() !== '')
    
    if (validPrompts.length === 0) {
      setError('Please enter at least one prompt')
      return
    }

    setIsGenerating(true)
    setError(null)
    setGeneratedImages([])
    setJobStatus(null)

    try {
      const response = await fetch('/api/generate-batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompts: validPrompts }),
      })

      if (!response.ok) {
        throw new Error('Failed to start batch generation')
      }

      const result = await response.json()
      setCurrentJob(result.job_id)
    } catch (err) {
      setError(err.message)
      setIsGenerating(false)
    }
  }

  const handleDownload = async (imagePath) => {
    try {
      const response = await fetch(`/api/download/${imagePath}`)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = imagePath
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      console.error('Download failed:', err)
    }
  }

  const clearAll = () => {
    setPrompts(Array(10).fill(''))
    setBulkPrompts('')
    setGeneratedImages([])
    setJobStatus(null)
    setError(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <Sparkles className="h-8 w-8 text-indigo-600" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Bulk AI Image Generator
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-300 text-lg">
            Generate up to 10 AI images simultaneously using Gemini Imagen 3
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Progress Card */}
        {isGenerating && jobStatus && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                Generating Images
              </CardTitle>
              <CardDescription>
                Processing {jobStatus.total_count} prompts...
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={jobStatus.progress} className="w-full" />
              <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300">
                <span>Progress: {Math.round(jobStatus.progress)}%</span>
                <span>
                  {jobStatus.completed_count} completed, {jobStatus.failed_count} failed
                </span>
              </div>
              {jobStatus.current_prompt && (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Current: {jobStatus.current_prompt.substring(0, 50)}...
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Prompt Input Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5" />
              Image Prompts
            </CardTitle>
            <CardDescription>
              Enter up to 10 prompts for AI image generation. Each prompt will generate one unique image.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Tabs defaultValue="individual" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="individual" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Individual Prompts
                </TabsTrigger>
                <TabsTrigger value="bulk" className="flex items-center gap-2">
                  <Copy className="h-4 w-4" />
                  Bulk Paste
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="individual" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {prompts.map((prompt, index) => (
                    <div key={index} className="space-y-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Prompt {index + 1}
                      </label>
                      <Textarea
                        placeholder={`Enter your image prompt ${index + 1}...`}
                        value={prompt}
                        onChange={(e) => handlePromptChange(index, e.target.value)}
                        className="min-h-[80px] resize-none"
                        disabled={isGenerating}
                      />
                    </div>
                  ))}
                </div>
              </TabsContent>
              
              <TabsContent value="bulk" className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Paste Multiple Prompts (one per line, max 10)
                  </label>
                  <Textarea
                    placeholder="Paste your prompts here, one per line:&#10;A beautiful sunset over mountains&#10;A cute cat playing with yarn&#10;A futuristic city skyline&#10;..."
                    value={bulkPrompts}
                    onChange={(e) => setBulkPrompts(e.target.value)}
                    className="min-h-[200px]"
                    disabled={isGenerating}
                  />
                  <Button 
                    onClick={handleBulkPaste}
                    disabled={isGenerating || !bulkPrompts.trim()}
                    variant="outline"
                    className="w-full"
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    Distribute to Individual Fields
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
            
            <div className="flex gap-3 pt-4">
              <Button 
                onClick={handleGenerate} 
                disabled={isGenerating || prompts.every(p => p.trim() === '')}
                className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Images
                  </>
                )}
              </Button>
              <Button 
                variant="outline" 
                onClick={clearAll}
                disabled={isGenerating}
              >
                Clear All
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Generated Images Gallery */}
        {generatedImages.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                Generated Images
                <Badge variant="secondary">{generatedImages.length}</Badge>
              </CardTitle>
              <CardDescription>
                Click on any image to download it to your device.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {generatedImages.map((image, index) => (
                  <div key={index} className="space-y-3">
                    <div className="relative group">
                      <img
                        src={`/api/download/${image.image_path}`}
                        alt={`Generated image ${index + 1}`}
                        className="w-full h-48 object-cover rounded-lg border shadow-sm group-hover:shadow-md transition-shadow cursor-pointer"
                        onClick={() => handleDownload(image.image_path)}
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all rounded-lg flex items-center justify-center">
                        <Download className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                        {image.prompt}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownload(image.image_path)}
                        className="w-full"
                      >
                        <Download className="mr-2 h-3 w-3" />
                        Download
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

export default App

