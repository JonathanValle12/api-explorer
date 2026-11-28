import React from 'react'
import LoadingError from './LoadingError';

interface ApiViewContainer {
    title: string;
    description: string;
    loading: boolean;
    error: string | null;
    children: React.ReactNode;
}

export default function ApiViewContainer({title, description, loading, error, children,}: ApiViewContainer){
  return (
    <div className='space-y-6 bg-white p-6 rounded-lg border border-gray-200 shadow-sm'>
        <div>
            <h2 className='text-2xl font-bold'>{title}</h2>
            <p className='text-gray-500 text-sm mt-1'>{description}</p>
        </div>

        <LoadingError loading={loading} error={error} />

        <div className='mt-4'>{children}</div>
    </div>
  )
}
