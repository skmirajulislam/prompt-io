import { NextResponse } from 'next/server';
import { uploadImage } from '@/lib/cloudinary';

/**
 * API route for uploading images to Cloudinary
 */
export async function POST(req: Request) {
    try {
        const formData = await req.formData();
        const files = formData.getAll('images') as File[];

        if (!files || files.length === 0) {
            return NextResponse.json({ message: 'No images provided' }, { status: 400 });
        }

        if (files.length > 3) {
            return NextResponse.json({ message: 'Maximum 3 images allowed' }, { status: 400 });
        }

        const uploadPromises = files.map(async (file) => {
            const arrayBuffer = await file.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            // Convert buffer to base64 string for Cloudinary upload
            const base64 = `data:${file.type};base64,${buffer.toString('base64')}`;
            const result = await uploadImage(base64, 'prompt-examples');
            return result.secure_url;
        });

        const urls = await Promise.all(uploadPromises);

        return NextResponse.json({ message: 'Images uploaded successfully', urls }, { status: 200 });
    } catch (error) {
        console.error('Image upload API error:', error);
        return NextResponse.json({ message: 'Failed to upload images' }, { status: 500 });
    }
}