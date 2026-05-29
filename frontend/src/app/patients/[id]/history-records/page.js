'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/common/Navbar';

export default function HistoryRecordsPage() {
  const params = useParams();
  const router = useRouter();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:5000/api';

  useEffect(() => {
    const fetchPatientRecord = async () => {
      try {
        const token = localStorage.getItem('haqms_token');

        const res = await fetch(
          `${API_BASE_URL}/patients/${params.id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await res.json();

        if (!res.ok) {
          throw new Error(
            data.error || 'Failed to fetch patient record'
          );
        }

        setPatient(data);
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchPatientRecord();
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading patient records...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-red-500">
            Failed To Load Patient Records
          </h1>

          <p className="mt-4 text-slate-500">{error}</p>

          <button
            onClick={() => router.back()}
            className="mt-6 px-6 py-3 bg-teal-600 text-white rounded-xl"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="max-w-5xl mx-auto p-6">
        <div className="glass p-8 rounded-2xl shadow-lg">
          <h1 className="text-4xl font-black mb-6">
            Patient Clinical Record
          </h1>

          <div className="space-y-4">
            <div>
              <strong>Name:</strong> {patient.name}
            </div>

            <div>
              <strong>Age:</strong> {patient.age}
            </div>

            <div>
              <strong>Gender:</strong> {patient.gender}
            </div>

            <div>
              <strong>Phone:</strong> {patient.phoneNumber}
            </div>

            <div>
              <strong>Email:</strong>{' '}
              {patient.email || 'N/A'}
            </div>

            <div>
              <strong>Medical History:</strong>{' '}
              {patient.medicalHistory || 'No history available'}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}