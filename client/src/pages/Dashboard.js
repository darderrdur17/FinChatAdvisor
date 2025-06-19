import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  PieChart, 
  AlertCircle,
  CheckCircle,
  Target,
  Calendar,
  Plus
} from 'lucide-react';
import { PieChart as RechartsPieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  
  // Mock data - in production, this would come from API
  const budgetData = {
    monthlyIncome: 5000,
    totalBudgeted: 4200,
    totalSpent: 3650,
    categories: {
      housing: { budgeted: 1500, spent: 1500 },
      food: { budgeted: 600, spent: 720 },
      transportation: { budgeted: 400, spent: 380 },
      utilities: { budgeted: 200, spent: 185 },
      entertainment: { budgeted: 300, spent: 250 },
      savings: { budgeted: 800, spent: 800 },
      miscellaneous: { budgeted: 400, spent: 315 }
    }
  };

  const spendingTrends = [
    { month: 'Jan', amount: 3200 },
    { month: 'Feb', amount: 3400 },
    { month: 'Mar', amount: 3650 },
    { month: 'Apr', amount: 3500 },
    { month: 'May', amount: 3800 },
    { month: 'Jun', amount: 3650 }
  ];

  const pieChartData = Object.entries(budgetData.categories).map(([category, data]) => ({
    name: category.charAt(0).toUpperCase() + category.slice(1),
    value: data.spent,
    color: getCategoryColor(category)
  }));

  const goals = [
    { name: 'Emergency Fund', target: 15000, current: 8500, dueDate: '2024-12-31' },
    { name: 'Vacation', target: 3000, current: 1200, dueDate: '2024-07-15' },
    { name: 'New Car', target: 25000, current: 5000, dueDate: '2025-06-01' }
  ];

  const alerts = [
    { type: 'warning', message: 'Food spending is 20% over budget this month', category: 'food' },
    { type: 'success', message: 'Great job staying under budget for transportation!', category: 'transportation' },
    { type: 'info', message: 'Your savings rate is 16% - excellent work!', category: 'savings' }
  ];

  function getCategoryColor(category) {
    const colors = {
      housing: '#3B82F6',
      food: '#10B981',
      transportation: '#F59E0B',
      utilities: '#EF4444',
      entertainment: '#8B5CF6',
      savings: '#06B6D4',
      miscellaneous: '#6B7280'
    };
    return colors[category] || '#6B7280';
  }

  const savingsRate = Math.round((budgetData.categories.savings.spent / budgetData.monthlyIncome) * 100);
  const totalSpentPercentage = Math.round((budgetData.totalSpent / budgetData.monthlyIncome) * 100);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Financial Dashboard</h1>
          <p className="text-gray-600">Track your spending, monitor goals, and optimize your budget</p>
        </motion.div>

        {/* Tabs */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'budget', label: 'Budget' },
                { id: 'goals', label: 'Goals' },
                { id: 'analytics', label: 'Analytics' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl shadow-soft p-6">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Monthly Income</p>
                    <p className="text-2xl font-bold text-gray-900">${budgetData.monthlyIncome.toLocaleString()}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-soft p-6">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Savings Rate</p>
                    <p className="text-2xl font-bold text-gray-900">{savingsRate}%</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-soft p-6">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <PieChart className="w-6 h-6 text-purple-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Spent</p>
                    <p className="text-2xl font-bold text-gray-900">${budgetData.totalSpent.toLocaleString()}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-soft p-6">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Target className="w-6 h-6 text-orange-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Remaining</p>
                    <p className="text-2xl font-bold text-gray-900">${(budgetData.monthlyIncome - budgetData.totalSpent).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Alerts */}
            <div className="bg-white rounded-xl shadow-soft p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Alerts & Insights</h2>
              <div className="space-y-3">
                {alerts.map((alert, index) => (
                  <div key={index} className={`flex items-start p-3 rounded-lg ${
                    alert.type === 'warning' ? 'bg-yellow-50' :
                    alert.type === 'success' ? 'bg-green-50' : 'bg-blue-50'
                  }`}>
                    <div className="flex-shrink-0">
                      {alert.type === 'warning' && <AlertCircle className="w-5 h-5 text-yellow-600" />}
                      {alert.type === 'success' && <CheckCircle className="w-5 h-5 text-green-600" />}
                      {alert.type === 'info' && <TrendingUp className="w-5 h-5 text-blue-600" />}
                    </div>
                    <p className={`ml-3 text-sm ${
                      alert.type === 'warning' ? 'text-yellow-800' :
                      alert.type === 'success' ? 'text-green-800' : 'text-blue-800'
                    }`}>
                      {alert.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white rounded-xl shadow-soft p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Spending by Category</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`$${value}`, 'Amount']} />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-xl shadow-soft p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Spending Trends</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={spendingTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`$${value}`, 'Spending']} />
                    <Bar dataKey="amount" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>
        )}

        {/* Budget Tab */}
        {activeTab === 'budget' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-soft p-6"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Budget Breakdown</h2>
              <button className="btn-primary flex items-center">
                <Plus className="w-4 h-4 mr-2" />
                Add Category
              </button>
            </div>
            
            <div className="space-y-4">
              {Object.entries(budgetData.categories).map(([category, data]) => {
                const percentage = (data.spent / data.budgeted) * 100;
                const isOverBudget = data.spent > data.budgeted;
                
                return (
                  <div key={category} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-semibold text-gray-900 capitalize">{category}</h3>
                      <div className="text-right">
                        <span className={`text-lg font-bold ${isOverBudget ? 'text-red-600' : 'text-gray-900'}`}>
                          ${data.spent}
                        </span>
                        <span className="text-gray-500 text-sm"> / ${data.budgeted}</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div 
                        className={`h-3 rounded-full transition-all duration-300 ${
                          isOverBudget ? 'bg-red-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      ></div>
                    </div>
                    <div className="mt-2 text-sm text-gray-600">
                      {Math.round(percentage)}% of budget used
                      {isOverBudget && (
                        <span className="text-red-600 font-medium ml-2">
                          (${data.spent - data.budgeted} over)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Goals Tab */}
        {activeTab === 'goals' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Financial Goals</h2>
              <button className="btn-primary flex items-center">
                <Plus className="w-4 h-4 mr-2" />
                Add Goal
              </button>
            </div>

            {goals.map((goal, index) => {
              const progress = (goal.current / goal.target) * 100;
              const remaining = goal.target - goal.current;
              
              return (
                <div key={index} className="bg-white rounded-xl shadow-soft p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900">{goal.name}</h3>
                      <div className="flex items-center text-sm text-gray-600 mt-1">
                        <Calendar className="w-4 h-4 mr-1" />
                        Due: {new Date(goal.dueDate).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-gray-900">${goal.current.toLocaleString()}</p>
                      <p className="text-sm text-gray-600">of ${goal.target.toLocaleString()}</p>
                    </div>
                  </div>
                  
                  <div className="w-full bg-gray-200 rounded-full h-4 mb-4">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-purple-600 h-4 rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">{Math.round(progress)}% complete</span>
                    <span className="text-gray-600">${remaining.toLocaleString()} remaining</span>
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-soft p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Financial Analytics</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Income</span>
                    <span className="font-semibold">${budgetData.monthlyIncome.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Expenses</span>
                    <span className="font-semibold">${budgetData.totalSpent.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Net Savings</span>
                    <span className="font-semibold text-green-600">
                      ${(budgetData.monthlyIncome - budgetData.totalSpent).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-gray-600">Savings Rate</span>
                    <span className="font-semibold text-blue-600">{savingsRate}%</span>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Budget Health Score</h3>
                <div className="flex items-center justify-center">
                  <div className="relative w-32 h-32">
                    <div className="w-32 h-32 rounded-full bg-gradient-to-r from-green-400 to-blue-500 flex items-center justify-center">
                      <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center">
                        <span className="text-2xl font-bold text-gray-900">85</span>
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-center text-sm text-gray-600 mt-4">
                  Great job! Your budget is well-balanced and you're on track to meet your financial goals.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Dashboard; 