import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Camera, Upload, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/library';

interface BarcodeScannerProps {
  onProductScanned: (productId: string) => void;
  onError?: (error: string) => void;
}

export function BarcodeScanner({ onProductScanned, onError }: BarcodeScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{
    success: boolean;
    message: string;
    productId?: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  // Decode barcode from uploaded image
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    setScanResult(null);

    try {
      const codeReader = new BrowserMultiFormatReader();
      const imageUrl = URL.createObjectURL(file);
      
      const result = await codeReader.decodeFromImageUrl(imageUrl);
      
      // Extract product ID from the decoded text
      // Assuming the QR code contains a URL like: http://domain.com/products/{productId}
      // Or just the product ID itself
      const decodedText = result.getText();
      const productId = extractProductId(decodedText);
      
      if (productId) {
        setScanResult({
          success: true,
          message: `Product found: ${productId}`,
          productId
        });
        onProductScanned(productId);
      } else {
        throw new Error('Could not extract product ID from barcode');
      }
      
      URL.revokeObjectURL(imageUrl);
    } catch (error) {
      console.error('Barcode scanning error:', error);
      const errorMessage = error instanceof NotFoundException 
        ? 'No barcode found in image. Please ensure the barcode is clear and well-lit.'
        : 'Failed to scan barcode. Please try again.';
      
      setScanResult({
        success: false,
        message: errorMessage
      });
      
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setIsScanning(false);
    }
  };

  // Start camera scanning
  const startCameraScanning = async () => {
    setIsScanning(true);
    setScanResult(null);

    try {
      if (!codeReaderRef.current) {
        codeReaderRef.current = new BrowserMultiFormatReader();
      }

      const videoInputDevices = await codeReaderRef.current.listVideoInputDevices();
      
      if (videoInputDevices.length === 0) {
        throw new Error('No camera found on this device');
      }

      // Use the first available camera (or back camera on mobile)
      const selectedDeviceId = videoInputDevices[0].deviceId;

      await codeReaderRef.current.decodeFromVideoDevice(
        selectedDeviceId,
        videoRef.current!,
        (result, error) => {
          if (result) {
            const decodedText = result.getText();
            const productId = extractProductId(decodedText);
            
            if (productId) {
              setScanResult({
                success: true,
                message: `Product found: ${productId}`,
                productId
              });
              onProductScanned(productId);
              stopCameraScanning();
            }
          }
          
          if (error && !(error instanceof NotFoundException)) {
            console.error('Camera scan error:', error);
          }
        }
      );
    } catch (error) {
      console.error('Camera error:', error);
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Failed to access camera. Please check permissions.';
      
      setScanResult({
        success: false,
        message: errorMessage
      });
      
      if (onError) {
        onError(errorMessage);
      }
      
      setIsScanning(false);
    }
  };

  // Stop camera scanning
  const stopCameraScanning = () => {
    if (codeReaderRef.current) {
      codeReaderRef.current.reset();
    }
    setIsScanning(false);
  };

  // Extract product ID from decoded barcode text
  const extractProductId = (decodedText: string): string | null => {
    try {
      // Case 1: URL format like http://domain.com/products/{productId}
      if (decodedText.includes('/products/')) {
        const match = decodedText.match(/\/products\/([^/?#]+)/);
        return match ? match[1] : null;
      }
      
      // Case 2: Just the product ID (UUID format)
      if (decodedText.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
        return decodedText;
      }
      
      // Case 3: Custom product ID format (e.g., PROD-12345)
      // Adjust this regex based on your product ID format
      if (decodedText.match(/^[A-Z]+-\d+$/i)) {
        return decodedText;
      }
      
      // If none of the above, return the decoded text as-is
      // The backend will validate if it's a valid product ID
      return decodedText;
    } catch (error) {
      console.error('Error extracting product ID:', error);
      return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Scan Barcode/QR Code</CardTitle>
        <CardDescription>
          Upload a barcode image or use your camera to add products to the invoice
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isScanning}
            variant="outline"
            className="flex-1"
          >
            <Upload className="mr-2 h-4 w-4" />
            Upload Image
          </Button>
          
          {!isScanning ? (
            <Button
              onClick={startCameraScanning}
              className="flex-1"
            >
              <Camera className="mr-2 h-4 w-4" />
              Use Camera
            </Button>
          ) : (
            <Button
              onClick={stopCameraScanning}
              variant="destructive"
              className="flex-1"
            >
              Stop Scanning
            </Button>
          )}
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />

        {/* Camera video preview */}
        {isScanning && (
          <div className="relative rounded-lg overflow-hidden bg-black">
            <video
              ref={videoRef}
              className="w-full h-64 object-cover"
              playsInline
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="border-2 border-white w-48 h-48 rounded-lg opacity-50" />
            </div>
            <div className="absolute bottom-2 left-2 right-2 text-center text-white text-sm bg-black/50 rounded p-2">
              Position barcode/QR code within the frame
            </div>
          </div>
        )}

        {/* Loading indicator */}
        {isScanning && !videoRef.current?.srcObject && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Starting scanner...</span>
          </div>
        )}

        {/* Scan result */}
        {scanResult && (
          <Alert variant={scanResult.success ? 'default' : 'destructive'}>
            {scanResult.success ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            <AlertDescription>
              {scanResult.message}
            </AlertDescription>
          </Alert>
        )}

        {/* Instructions */}
        <div className="text-sm text-muted-foreground space-y-1">
          <p className="font-medium">Tips for best results:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Ensure good lighting</li>
            <li>Keep the barcode/QR code flat and in focus</li>
            <li>Avoid glare and shadows</li>
            <li>Hold steady when using camera</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
