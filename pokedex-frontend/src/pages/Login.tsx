import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { gql, useMutation } from '@apollo/client';
import { useAuthStore } from '../lib/authStore';
import { AuthForm } from '../components/common/AuthForm';

const LOGIN_MUTATION = gql`
  mutation Login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      token
      user {
        id
        username
        email
        isAdmin
      }
    }
  }
`;

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  const [loginMutation, { loading }] = useMutation(LOGIN_MUTATION);
  const setAuth = useAuthStore(state => state.setAuth);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const { data } = await loginMutation({
        variables: { username, password }
      });
      if (data?.login) {
        setAuth(data.login.token, data.login.user);
        navigate('/dashboard');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed');
    }
  };

  return (
    <AuthForm
      username={username} password={password}
      onUsername={setUsername} onPassword={setPassword}
      onSubmit={handleLogin} loading={loading} error={errorMsg} />
  );
}
