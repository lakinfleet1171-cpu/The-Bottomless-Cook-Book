
import React from 'react';

interface ErrorAlertProps {
  message: string;
}

const ErrorAlert: React.FC<ErrorAlertProps> = ({ message }) => {
  return (
    <div className="w-full max-w-2xl bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-lg shadow-md" role="alert">
      <div className="flex">
        <div className="py-1">
            <svg className="fill-current h-6 w-6 text-red-500 mr-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M2.93 17.07A10 10 0 1 1 17.07 2.93 10 10 0 0 1 2.93 17.07zM11.414 9l2.829-2.829a1 1 0 0 0-1.414-1.414L10 7.586 7.172 4.757a1 1 0 0 0-1.414 1.414L8.586 9l-2.829 2.829a1 1 0 1 0 1.414 1.414L10 10.414l2.829 2.829a1 1 0 0 0 1.414-1.414L11.414 9z"/></svg>
        </div>
        <div>
            <p className="font-bold">An error occurred</p>
            <p className="text-sm">{message}</p>
        </div>
      </div>
    </div>
  );
};

export default ErrorAlert;
