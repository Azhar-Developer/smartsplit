import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { User, Mail, Lock, Loader2 } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import api from '../lib/axios';

export default function Register() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const password = watch('password');

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      // Remove confirmPassword from API request
      const { confirmPassword, ...registerData } = data;
      const response = await api.post('/auth/register', registerData);
      
      login(response.data.token, response.data.user);
      toast.success('Account created successfully!');
      navigate('/');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Registration failed');
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      const response = await api.post('/auth/google', { credential: credentialResponse.credential });
      login(response.data.token, response.data.user);
      toast.success('Successfully authorized via Google!');
      navigate('/');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Google configuration failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/10 rounded-full blur-3xl opacity-50 -translate-y-1/2 translate-x-1/3" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-tertiary-container/10 rounded-full blur-3xl opacity-50 translate-y-1/3 -translate-x-1/2" />

      <div className="max-w-md w-full bg-surface p-8 rounded-3xl shadow-xl border border-outline-variant/10 relative z-10 glass-card">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-on-surface mb-2 tracking-tight">Create Account</h1>
          <p className="text-sm text-secondary">Join Smart Expense Splitter today</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-on-surface ml-1">Full Name</label>
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary group-focus-within:text-primary transition-colors" />
              <input 
                {...register('full_name', { required: 'Name is required', minLength: { value: 3, message: 'Minimum 3 characters' } })}
                type="text" 
                placeholder="John Doe"
                className="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-xl py-3 pl-12 pr-4 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-outline"
              />
            </div>
            {errors.full_name && <span className="text-xs text-error font-medium ml-1">{errors.full_name.message as string}</span>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-on-surface ml-1">Email</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary group-focus-within:text-primary transition-colors" />
              <input 
                {...register('email', { 
                  required: 'Email is required',
                  pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email address' }
                })}
                type="email" 
                placeholder="you@example.com"
                className="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-xl py-3 pl-12 pr-4 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-outline"
              />
            </div>
            {errors.email && <span className="text-xs text-error font-medium ml-1">{errors.email.message as string}</span>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-on-surface ml-1">Password</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary group-focus-within:text-primary transition-colors" />
              <input 
                {...register('password', { 
                  required: 'Password is required',
                  minLength: { value: 6, message: 'Minimum 6 characters' }
                })}
                type="password" 
                placeholder="••••••••"
                className="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-xl py-3 pl-12 pr-4 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-outline"
              />
            </div>
            {errors.password && <span className="text-xs text-error font-medium ml-1">{errors.password.message as string}</span>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-on-surface ml-1">Confirm Password</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary group-focus-within:text-primary transition-colors" />
              <input 
                {...register('confirmPassword', { 
                  validate: value => value === password || 'Passwords do not match'
                })}
                type="password" 
                placeholder="••••••••"
                className="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-xl py-3 pl-12 pr-4 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-outline"
              />
            </div>
            {errors.confirmPassword && <span className="text-xs text-error font-medium ml-1">{errors.confirmPassword.message as string}</span>}
          </div>

          <button 
            disabled={isSubmitting}
            type="submit" 
            className="w-full bg-primary text-white font-bold py-3.5 rounded-xl shadow-[0_4px_14px_rgba(33,150,243,0.3)] hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:active:scale-100 mt-2"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Account'}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-outline-variant/30" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-surface px-2 text-secondary font-bold tracking-widest">Or join with</span>
          </div>
        </div>

        <div className="flex justify-center mb-6">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => toast.error('Google initialization failed')}
            useOneTap
            shape="pill"
            theme="outline"
          />
        </div>

        <p className="text-center text-sm text-secondary mt-6">
          Already have an account? <Link to="/login" className="font-bold text-primary hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
