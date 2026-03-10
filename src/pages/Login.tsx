import React, { useState } from 'react';
import { User, UserRole } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [role, setRole] = useState<UserRole>('STUDENT');

  const handleLogin = () => {
    onLogin({
      id: role === 'STUDENT' ? 'S1' : 'F1',
      name: role === 'STUDENT' ? 'Test Student' : 'Test Faculty',
      role: role,
      email: `${role.toLowerCase()}@test.com`,
    });
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-100">
      <div className="p-8 bg-white rounded-xl shadow-md w-96">
        <h1 className="text-2xl font-bold mb-6 text-center">Login</h1>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Select Role</label>
          <select 
            className="w-full p-2 border rounded-lg"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
          >
            <option value="STUDENT">Student</option>
            <option value="FACULTY">Faculty</option>
            <option value="PRINCIPAL">Principal</option>
            <option value="STAFF">Staff</option>
          </select>
        </div>
        <button 
          onClick={handleLogin}
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Login
        </button>
      </div>
    </div>
  );
};

export default Login;
