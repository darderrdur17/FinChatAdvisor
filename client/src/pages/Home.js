import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  MessageCircle, 
  BarChart3, 
  GamepadIcon, 
  Newspaper,
  TrendingUp,
  Brain,
  Shield,
  Users,
  Sparkles,
  ArrowRight
} from 'lucide-react';

const Home = () => {
  const features = [
    {
      icon: MessageCircle,
      title: 'AI Financial Advisor',
      description: 'Get personalized financial advice through our intelligent chatbot powered by advanced AI.',
      link: '/chat',
      color: 'text-blue-500'
    },
    {
      icon: BarChart3,
      title: 'Smart Dashboard',
      description: 'Track your expenses, budget, and financial goals with beautiful visualizations.',
      link: '/dashboard',
      color: 'text-green-500'
    },
    {
      icon: GamepadIcon,
      title: 'Learning Games',
      description: 'Master financial concepts through interactive games and quizzes.',
      link: '/games',
      color: 'text-purple-500'
    },
    {
      icon: Newspaper,
      title: 'Financial News',
      description: 'Stay updated with the latest financial news and market insights.',
      link: '/news',
      color: 'text-orange-500'
    }
  ];

  const stats = [
    { label: 'Users Helped', value: '10,000+', icon: Users },
    { label: 'Financial Goals Achieved', value: '5,000+', icon: TrendingUp },
    { label: 'AI Accuracy', value: '95%', icon: Brain },
    { label: 'Security Rating', value: 'A+', icon: Shield }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 text-white">
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <div className="flex justify-center mb-6">
              <div className="bg-white bg-opacity-10 rounded-full p-3">
                <Sparkles className="w-12 h-12 text-yellow-300" />
              </div>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Master Your Money with
              <span className="block bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
                AI-Powered Guidance
              </span>
            </h1>
            <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto text-blue-100">
              Learn financial literacy through interactive conversations, games, and personalized insights. 
              Your journey to financial freedom starts here.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link 
                to="/chat" 
                className="inline-flex items-center px-8 py-4 bg-white text-blue-600 font-semibold rounded-lg hover:bg-blue-50 transition-colors"
              >
                Start Chatting
                <MessageCircle className="ml-2 w-5 h-5" />
              </Link>
              <Link 
                to="/games" 
                className="inline-flex items-center px-8 py-4 bg-transparent border-2 border-white text-white font-semibold rounded-lg hover:bg-white hover:text-blue-600 transition-colors"
              >
                Play Games
                <GamepadIcon className="ml-2 w-5 h-5" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="text-center"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mb-4">
                  <stat.icon className="w-6 h-6 text-blue-600" />
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">{stat.value}</div>
                <div className="text-gray-600">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Master Finance
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              From AI-powered advice to interactive games, we provide all the tools you need 
              to build financial literacy and achieve your money goals.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="group"
              >
                <Link to={feature.link} className="block">
                  <div className="bg-white rounded-xl p-6 shadow-soft hover:shadow-medium transition-shadow duration-300 group-hover:scale-105 transform transition-transform">
                    <div className={`inline-flex items-center justify-center w-12 h-12 rounded-lg mb-4 ${feature.color} bg-opacity-10`}>
                      <feature.icon className={`w-6 h-6 ${feature.color}`} />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                    <p className="text-gray-600 mb-4">{feature.description}</p>
                    <div className="flex items-center text-blue-600 font-medium group-hover:text-blue-700">
                      Learn more
                      <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              Ready to Transform Your Financial Future?
            </h2>
            <p className="text-xl mb-8 text-blue-100">
              Join thousands of users who have already started their journey to financial literacy
            </p>
            <Link 
              to="/chat" 
              className="inline-flex items-center px-8 py-4 bg-white text-blue-600 font-semibold rounded-lg hover:bg-blue-50 transition-colors"
            >
              Get Started Today
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Home; 