import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { gql, useMutation } from '@apollo/client';
import { useAuthStore } from '../lib/authStore';
import { AuthForm } from '../components/common/AuthForm';
import { InputField } from '../components/common/InputField';

const REGISTER_MUTATION = gql`
  mutation Register($username: String!, $email: String!, $password: String!) {
    register(username: $username, email: $email, password: $password) {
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

export default function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  const [registerMutation, { loading }] = useMutation(REGISTER_MUTATION);
  const setAuth = useAuthStore(state => state.setAuth);
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const { data } = await registerMutation({
        variables: { username, email, password }
      });
      if (data?.register) {
        setAuth(data.register.token, data.register.user);
        navigate('/dashboard');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed');
    }
  };

  return (
    <AuthForm register
      username={username} password={password}
      onUsername={setUsername} onPassword={setPassword}
      onSubmit={handleRegister} loading={loading} error={errorMsg}>
      <InputField label="Email" type="email" autoComplete="email" value={email}
        onChange={(event) => setEmail(event.target.value)} required />
    </AuthForm>
  );
}
