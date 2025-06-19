import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Zap, 
  Brain, 
  Trophy, 
  Clock, 
  Users, 
  Star,
  ArrowRight,
  Play,
  Target
} from 'lucide-react';

const Games = () => {
  const games = [
    {
      id: 'budget-blitz',
      title: 'Budget Blitz',
      description: 'Test your budgeting skills under time pressure! Allocate monthly income across different expense categories.',
      icon: Zap,
      color: 'from-blue-500 to-purple-600',
      difficulty: 'Beginner',
      duration: '2 min',
      players: '1,234',
      features: [
        'Real-world scenarios',
        'Time-based challenges',
        'Instant feedback',
        'Progressive difficulty'
      ],
      link: '/games/budget-blitz'
    },
    {
      id: 'quiz-quest',
      title: 'Quiz Quest',
      description: 'Journey through financial literacy with progressive quizzes covering budgeting, investing, and more.',
      icon: Brain,
      color: 'from-green-500 to-teal-600',
      difficulty: 'All Levels',
      duration: '5 min',
      players: '2,156',
      features: [
        'Multiple difficulty levels',
        'Comprehensive topics',
        'Achievement system',
        'Detailed explanations'
      ],
      link: '/games/quiz-quest'
    }
  ];

  const achievements = [
    { name: 'Budget Master', description: 'Complete 10 Budget Blitz games', icon: Trophy, unlocked: true },
    { name: 'Quiz Champion', description: 'Score 90%+ on 5 consecutive quizzes', icon: Star, unlocked: true },
    { name: 'Speed Demon', description: 'Complete Budget Blitz in under 30 seconds', icon: Zap, unlocked: false },
    { name: 'Knowledge Seeker', description: 'Try all difficulty levels', icon: Brain, unlocked: false }
  ];

  const leaderboard = [
    { rank: 1, name: 'FinanceGuru', score: 2847, avatar: '🏆' },
    { rank: 2, name: 'MoneyMaster', score: 2534, avatar: '🥈' },
    { rank: 3, name: 'BudgetBeast', score: 2123, avatar: '🥉' },
    { rank: 4, name: 'You', score: 1856, avatar: '👤' },
    { rank: 5, name: 'CashFlow', score: 1623, avatar: '💰' }
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Learn Finance Through Play
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Master financial concepts through engaging games and challenges. 
            Track progress, earn achievements, and compete with others!
          </p>
        </motion.div>

        {/* Games Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {games.map((game, index) => (
            <motion.div
              key={game.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-xl shadow-soft overflow-hidden hover:shadow-medium transition-shadow"
            >
              <div className={`h-32 bg-gradient-to-r ${game.color} flex items-center justify-center`}>
                <game.icon className="w-16 h-16 text-white" />
              </div>
              
              <div className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-2xl font-bold text-gray-900">{game.title}</h3>
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <div className="flex items-center">
                      <Clock className="w-4 h-4 mr-1" />
                      {game.duration}
                    </div>
                    <div className="flex items-center">
                      <Users className="w-4 h-4 mr-1" />
                      {game.players}
                    </div>
                  </div>
                </div>

                <p className="text-gray-600 mb-4">{game.description}</p>

                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Difficulty</span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      game.difficulty === 'Beginner' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {game.difficulty}
                    </span>
                  </div>
                </div>

                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Features:</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {game.features.map((feature, i) => (
                      <div key={i} className="flex items-center text-sm text-gray-600">
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2"></div>
                        {feature}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="inline-flex items-center justify-center w-full px-6 py-3 bg-gray-400 text-white font-semibold rounded-lg cursor-not-allowed">
                  <Play className="w-5 h-5 mr-2" />
                  Available on Mobile App
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Achievements */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-xl shadow-soft p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <Trophy className="w-6 h-6 mr-2 text-yellow-500" />
              Achievements
            </h2>
            <div className="space-y-4">
              {achievements.map((achievement, index) => (
                <div key={index} className={`flex items-center p-3 rounded-lg ${
                  achievement.unlocked ? 'bg-yellow-50' : 'bg-gray-50'
                }`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    achievement.unlocked ? 'bg-yellow-500' : 'bg-gray-300'
                  }`}>
                    <achievement.icon className={`w-5 h-5 ${
                      achievement.unlocked ? 'text-white' : 'text-gray-500'
                    }`} />
                  </div>
                  <div className="ml-4 flex-1">
                    <h3 className={`font-semibold ${
                      achievement.unlocked ? 'text-gray-900' : 'text-gray-500'
                    }`}>
                      {achievement.name}
                    </h3>
                    <p className="text-sm text-gray-600">{achievement.description}</p>
                  </div>
                  {achievement.unlocked && (
                    <div className="text-yellow-500">
                      <Star className="w-5 h-5 fill-current" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Leaderboard */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-xl shadow-soft p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <Target className="w-6 h-6 mr-2 text-blue-500" />
              Leaderboard
            </h2>
            <div className="space-y-3">
              {leaderboard.map((player, index) => (
                <div key={index} className={`flex items-center p-3 rounded-lg ${
                  player.name === 'You' ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'
                }`}>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm mr-3">
                    {player.rank}
                  </div>
                  <div className="text-2xl mr-3">{player.avatar}</div>
                  <div className="flex-1">
                    <div className={`font-semibold ${
                      player.name === 'You' ? 'text-blue-700' : 'text-gray-900'
                    }`}>
                      {player.name}
                    </div>
                    <div className="text-sm text-gray-600">{player.score} points</div>
                  </div>
                  {player.name === 'You' && (
                    <div className="text-blue-500">
                      <ArrowRight className="w-5 h-5" />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 text-center">
              <Link 
                to="/games/budget-blitz"
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Play to improve your ranking →
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Games; 