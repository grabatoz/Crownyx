import { useEffect, useState } from 'react';
import { Package, MessageSquare, Activity, LayoutList, BookOpen } from 'lucide-react';
import { Card, CardContent } from '../components/common/Card';
import api from '../utils/api';
import { apiEndpoints } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

const today = () => new Date().toISOString().slice(0, 10);

export const Dashboard = () => {
  const { isAdminRole } = useAuth();
  const [stats, setStats] = useState({
    products: 0,
    reviews: 0,
    carousel: 0,
    catalogue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState({ data: [], date: today() });
  const [activityLoading, setActivityLoading] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (isAdminRole) fetchActivity();
  }, [isAdminRole]);

  const fetchActivity = async (date = today()) => {
    if (!isAdminRole) return;
    try {
      setActivityLoading(true);
      const res = await api.get(apiEndpoints.activity.list, {
        params: { date, limit: 50 },
      });
      const body = res.data;
      setActivity({
        data: Array.isArray(body?.data) ? body.data : [],
        date: body?.date || date,
      });
    } catch (error) {
      console.error('Error fetching activity:', error);
      setActivity({ data: [], date });
    } finally {
      setActivityLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const [productsRes, reviewsRes, carouselRes, catalogueRes] = await Promise.all([
        api.get(apiEndpoints.products.list),
        api.get(apiEndpoints.reviews.list),
        api.get(apiEndpoints.carousel.slides),
        api.get(apiEndpoints.catalogue.list),
      ]);

      const productsData = productsRes.data;
      const reviewsData = reviewsRes.data;
      const carouselData = carouselRes.data;
      const catalogueData = catalogueRes.data;

      const productsArray = Array.isArray(productsData) ? productsData : (productsData?.data || productsData?.products || []);
      const reviewsArray = Array.isArray(reviewsData) ? reviewsData : (reviewsData?.data || reviewsData?.reviews || []);
      const carouselArray = Array.isArray(carouselData) ? carouselData : (carouselData?.data || carouselData?.slides || []);
      const catalogueArray = Array.isArray(catalogueData) ? catalogueData : (catalogueData?.data || catalogueData?.catalogue || []);

      setStats({
        products: productsArray.length || 0,
        reviews: reviewsArray.length || 0,
        carousel: carouselArray.length || 0,
        catalogue: catalogueArray.length || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Products',
      value: stats.products,
      icon: Package,
      color: 'bg-blue-500',
    },
    {
      title: 'Total Reviews',
      value: stats.reviews,
      icon: MessageSquare,
      color: 'bg-purple-500',
    },
    {
      title: 'Total Carousel',
      value: stats.carousel,
      icon: LayoutList,
      color: 'bg-green-500',
    },
    {
      title: 'Total Catalogue',
      value: stats.catalogue,
      icon: BookOpen,
      color: 'bg-orange-500',
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-4"></div>
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">Welcome back! Here's what's happening.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mt-2">{stat.value}</p>
                  </div>
                  <div className={`${stat.color} p-3 rounded-lg`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {isAdminRole && (
        <div className="w-full lg:w-1/2">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Activity today
              </h2>
              <input
                type="date"
                value={activity.date}
                onChange={(e) => {
                  const date = e.target.value;
                  setActivity((prev) => ({ ...prev, date }));
                  fetchActivity(date);
                }}
                className="rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-1.5 text-sm"
              />
            </div>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden h-[320px] flex flex-col">
              <div className="flex-1 min-h-0 overflow-y-auto bg-gray-50 dark:bg-gray-900/50">
                {activityLoading ? (
                  <div className="p-6 text-center text-sm text-gray-500">Loading activity…</div>
                ) : activity.data.length === 0 ? (
                  <div className="p-6 text-center text-sm text-gray-500">No activity for this date.</div>
                ) : (
                  <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                    {activity.data.map((item) => {
                      const userName = item.user?.name || item.user?.email || 'Someone';
                      const actionLabel = item.action === 'CREATED' ? 'created' : 'updated';
                      const time = item.createdAt ? format(new Date(item.createdAt), 'HH:mm') : '';
                      return (
                        <li key={item.id} className="px-4 py-3 text-sm">
                          {item.entityType && (
                            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mr-1.5">
                              {item.entityType}
                            </span>
                          )}
                          <span className="font-medium text-gray-900 dark:text-gray-100">{item.entityLabel || item.entityType}</span>
                          {' '}
                          <span className="text-gray-600 dark:text-gray-400">{actionLabel}</span>
                          {' by '}
                          <span className="text-gray-700 dark:text-gray-300">{userName}</span>
                          {time && <span className="text-gray-500 dark:text-gray-400 ml-1">at {time}</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        </div>
      )}
    </div>
  );
};
