import { useEffect, useState } from 'react';
import { Package, MessageSquare, Activity, LayoutList, BookOpen, BarChart2, Users, Eye, MousePointer, Globe } from '../icons';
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
  const [analytics, setAnalytics] = useState({
    overview: null,
    trafficSources: [],
    topPages: [],
    demographics: null,
  });
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState(null);

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (isAdminRole) fetchActivity();
  }, [isAdminRole]);

  useEffect(() => {
    if (isAdminRole) fetchAnalytics();
  }, [isAdminRole]);

  const dateRange = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 28);
    return {
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
    };
  };

  const fetchAnalytics = async () => {
    if (!isAdminRole) return;
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    const { startDate, endDate } = dateRange();
    const params = { startDate, endDate, limit: 8 };
    try {
      const [overviewRes, trafficRes, topPagesRes, demographicsRes] = await Promise.all([
        api.get(apiEndpoints.analytics.overview, { params: { startDate, endDate } }),
        api.get(apiEndpoints.analytics.trafficSources, { params }).catch(() => ({ data: { data: [] } })),
        api.get(apiEndpoints.analytics.topPages, { params }).catch(() => ({ data: { data: [] } })),
        api.get(apiEndpoints.analytics.demographics, { params }).catch(() => ({ data: null })),
      ]);
      setAnalytics({
        overview: overviewRes?.data ?? null,
        trafficSources: trafficRes?.data?.data ?? [],
        topPages: topPagesRes?.data?.data ?? [],
        demographics: demographicsRes?.data ?? null,
      });
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setAnalyticsError(err?.response?.status === 404 ? 'Analytics endpoint not found' : 'Failed to load analytics');
      setAnalytics({ overview: null, trafficSources: [], topPages: [], demographics: null });
    } finally {
      setAnalyticsLoading(false);
    }
  };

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
      const res = await api.get(apiEndpoints.dashboard.stats);
      const data = res.data?.data ?? res.data;
      setStats({
        products: data?.products ?? 0,
        reviews: data?.reviews ?? 0,
        carousel: data?.carousel ?? 0,
        catalogue: data?.catalogue ?? 0,
      });
    } catch (error) {
      // Fallback: use individual endpoints until backend implements /dashboard/stats
      console.warn('Dashboard stats endpoint not available, using fallback:', error?.message);
      try {
        const [productsRes, reviewsRes, carouselRes, catalogueRes] = await Promise.all([
          api.get(apiEndpoints.products.list),
          api.get(apiEndpoints.reviews.list),
          api.get(apiEndpoints.carousel.slides),
          api.get(apiEndpoints.catalogue.list),
        ]);
        const productsArray = Array.isArray(productsRes.data) ? productsRes.data : (productsRes.data?.data || productsRes.data?.products || []);
        const reviewsArray = Array.isArray(reviewsRes.data) ? reviewsRes.data : (reviewsRes.data?.data || reviewsRes.data?.reviews || []);
        const carouselArray = Array.isArray(carouselRes.data) ? carouselRes.data : (carouselRes.data?.data || carouselRes.data?.slides || []);
        const catalogueArray = Array.isArray(catalogueRes.data) ? catalogueRes.data : (catalogueRes.data?.data || catalogueRes.data?.catalogue || []);
        setStats({
          products: productsRes.data?.meta?.total ?? productsArray.length,
          reviews: reviewsRes.data?.meta?.total ?? reviewsArray.length,
          carousel: carouselRes.data?.meta?.total ?? carouselArray.length,
          catalogue: catalogueRes.data?.meta?.total ?? catalogueArray.length,
        });
      } catch (fallbackErr) {
        console.error('Error fetching stats:', fallbackErr);
      }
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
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
                    }                )}
              </ul>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* GA4 Analytics (API) */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5" />
                  GA4 Analytics
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Last 28 days · Google Analytics 4
                </p>
              </div>
              <button
                type="button"
                onClick={fetchAnalytics}
                disabled={analyticsLoading}
                className="text-xs text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-50"
              >
                {analyticsLoading ? 'Loading…' : 'Refresh'}
              </button>
            </div>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden h-[320px] flex flex-col bg-gray-50 dark:bg-gray-900/50">
              <div className="flex-1 min-h-0 overflow-y-auto p-4">
                {analyticsLoading && !analytics.overview ? (
                  <div className="flex items-center justify-center h-full text-sm text-gray-500">Loading analytics…</div>
                ) : analyticsError ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <BarChart2 className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-3" />
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{analyticsError}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Ensure the backend analytics endpoints are configured.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {analytics.overview && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center gap-2 rounded-lg bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700">
                          <Users className="w-4 h-4 text-blue-500" />
                          <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Users</p>
                            <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{Number(analytics.overview.users ?? 0).toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700">
                          <MousePointer className="w-4 h-4 text-green-500" />
                          <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Sessions</p>
                            <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{Number(analytics.overview.sessions ?? 0).toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700">
                          <Eye className="w-4 h-4 text-purple-500" />
                          <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Page views</p>
                            <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{Number(analytics.overview.pageViews ?? 0).toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700">
                          <BarChart2 className="w-4 h-4 text-orange-500" />
                          <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Bounce rate</p>
                            <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{Number(analytics.overview.bounceRate ?? 0).toFixed(1)}%</p>
                          </div>
                        </div>
                      </div>
                    )}
                    {analytics.trafficSources?.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Traffic sources</p>
                        <ul className="space-y-1.5">
                          {analytics.trafficSources.map((row, i) => (
                            <li key={row.source ?? i} className="flex justify-between text-sm">
                              <span className="text-gray-700 dark:text-gray-300 capitalize truncate max-w-[140px]">{row.source ?? '—'}</span>
                              <span className="font-medium text-gray-900 dark:text-gray-100">{Number(row.sessions ?? 0).toLocaleString()}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {analytics.topPages?.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Top pages</p>
                        <ul className="space-y-1.5">
                          {analytics.topPages.map((row, i) => (
                            <li key={row.pagePath ?? i} className="flex justify-between text-sm gap-2">
                              <span className="text-gray-700 dark:text-gray-300 truncate max-w-[140px]" title={row.pagePath}>{row.pagePath || '/'}</span>
                              <span className="font-medium text-gray-900 dark:text-gray-100 shrink-0">{Number(row.pageViews ?? row.sessions ?? 0).toLocaleString()}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {analytics.demographics?.byCountry?.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1">
                          <Globe className="w-3 h-3" /> Top countries
                        </p>
                        <ul className="space-y-1.5">
                          {analytics.demographics.byCountry.slice(0, 5).map((row, i) => (
                            <li key={row.country ?? i} className="flex justify-between text-sm">
                              <span className="text-gray-700 dark:text-gray-300 truncate max-w-[140px]">{row.country ?? '—'}</span>
                              <span className="font-medium text-gray-900 dark:text-gray-100">{Number(row.users ?? 0).toLocaleString()}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {!analyticsLoading && !analyticsError && !analytics.overview && analytics.trafficSources.length === 0 && analytics.topPages.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <BarChart2 className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-2" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">No analytics data yet</p>
                      </div>
                    )}
                  </div>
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
