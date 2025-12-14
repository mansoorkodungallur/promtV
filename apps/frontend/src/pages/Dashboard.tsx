import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { Link } from 'react-router-dom';
import { PlusIcon, RocketLaunchIcon } from '@heroicons/react/24/outline';

export default function Dashboard() {
  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const response = await api.get('/users/stats');
      return response.data.stats;
    },
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Welcome to your prompt management workspace
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Prompts</h3>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            {stats?.promptCount || 0}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Outputs</h3>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            {stats?.outputCount || 0}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">This Month</h3>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            {stats?.outputsThisMonth || 0}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Cost</h3>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            ${stats?.totalCost?.toFixed(2) || '0.00'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Link
          to="/prompts/new"
          className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-lg shadow-lg p-8 text-white hover:from-primary-600 hover:to-primary-700 transition-all"
        >
          <PlusIcon className="w-12 h-12 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Create New Prompt</h2>
          <p>Start building your prompt library</p>
        </Link>

        <Link
          to="/playground"
          className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg shadow-lg p-8 text-white hover:from-purple-600 hover:to-purple-700 transition-all"
        >
          <RocketLaunchIcon className="w-12 h-12 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Try Playground</h2>
          <p>Test and execute your prompts</p>
        </Link>
      </div>
    </div>
  );
}
